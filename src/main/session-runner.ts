import { app } from "electron";
import fs from "node:fs/promises";
import path from "node:path";
import { aggregate } from "../shared/score";
import { usageTotals } from "../shared/usage";
import type { SessionSummary, SkillDraft, TrainRequest } from "../shared/types";
import { isAbortError } from "../trainer/abort";
import { normalizeRequest, type NormalizedTrain } from "../trainer/config";
import { prepareSkillDraft } from "../trainer/draft";
import { sessionRecord } from "../trainer/session-record";
import { sessionRoles } from "../trainer/session-roles";
import { assertSafeWorkspace } from "../trainer/isolate";
import { loadSkillBundle, sameBundle, writeSkillTree, type SkillBundle } from "../trainer/skill-bundle";
import { explain } from "./errors";
import { fineTune } from "./fine-tune";
import { currentLocale, t } from "./locale";
import { sessionEmitter } from "./session-events";
import { sessionProposer } from "./session-proposer";
import { usageRecorder } from "./session-usage";
import { stamp } from "./stamp";
import { noteTrainingState } from "./training-state";

/** What a running session hands back to its training tab as soon as it is known. */
export interface SessionOutcome {
  summary: SessionSummary | null;
  /** Folder that "apply changes" writes the best skill into. */
  skillRoot: string | null;
  /** The validated request, once the session accepted it. */
  config: NormalizedTrain | null;
}

/**
 * Runs one training tab: validates the request, drafts a skill for create and pretrain, then
 * fine-tunes when requested. Everything is recorded in a new session folder, including the tokens
 * and reported costs of every agent. Cancellation and failures end in a summary that keeps the
 * best skill so far; invalid requests throw. A session that leaves the skill unchanged records
 * its measurement in the project's training state right away; a changed skill is recorded once
 * the changes are applied.
 */
export async function runSession(
  request: TrainRequest,
  controller: AbortController,
  sessionId: string,
  outcome: SessionOutcome,
): Promise<SessionSummary> {
  const config = normalizeRequest(request, currentLocale());
  await assertProjectFolder(config.workspacePath);
  const bundle = config.workflow === "create" ? await newSkillBundle(config) : await loadSkillBundle(config.skillPath);
  outcome.summary = null;
  outcome.skillRoot = bundle.root;
  outcome.config = config;
  const sessionDir = await createSessionDir(config, bundle);
  const recorder = usageRecorder(sessionEmitter(sessionDir, sessionId));
  const emit = recorder.emit;
  const propose = sessionProposer(config, sessionDir, emit);
  let summary = initialSummary(config, bundle, sessionDir);
  try {
    let draft: SkillDraft | undefined;
    if (config.workflow !== "train") {
      draft = await prepareSkillDraft(config, bundle, controller.signal, propose, emit, currentLocale());
      summary = { ...summary, draft, bestSkill: draft.skill, bestFiles: draft.files };
      await fs.writeFile(path.join(sessionDir, "draft.md"), draft.skill);
      await writeSkillTree(path.join(sessionDir, "draft-skill"), draft.files);
    }
    if (config.trainAfterDraft) {
      const prepared = draft ? { ...bundle, document: draft.skill, files: draft.files } : bundle;
      const result = await fineTune(config, prepared, sessionDir, controller, emit, propose);
      summary = { ...result, workflow: config.workflow, draft, fineTuned: result.baseline.runs > 0,
        originalSkill: bundle.document, originalFiles: bundle.files, roles: summary.roles };
    }
  } catch (err) {
    if (isAbortError(err) || controller.signal.aborted) {
      summary.cancelled = true;
      emit({ type: "log", message: t("backend.cancelledDraft") });
    } else {
      summary.error = explain(err).message;
      emit({ type: "error", message: summary.error });
    }
  }
  summary = { ...summary, usage: recorder.runs() };
  await saveSessionResult(sessionDir, summary);
  if (sameBundle(summary.originalSkill, summary.bestSkill, summary.originalFiles, summary.bestFiles)) {
    const note = await noteTrainingState({ config, summary, skillRoot: bundle.root, improved: false });
    if (note) emit({ type: "log", message: note });
  }
  outcome.summary = summary;
  emit({ type: "done", summary });
  return summary;
}

/** Refuses broad folders such as the home directory and anything that is not a folder. */
async function assertProjectFolder(workspacePath: string): Promise<void> {
  assertSafeWorkspace(workspacePath);
  const workspaceStat = await fs.stat(workspacePath);
  if (!workspaceStat.isDirectory()) throw new Error(t("backend.projectNotFolder"));
}

/** An empty bundle at a destination that must not exist yet. */
async function newSkillBundle(config: NormalizedTrain): Promise<SkillBundle> {
  const root = path.resolve(config.skillPath);
  try {
    await fs.lstat(root);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      return { root, document: "", files: [], name: config.skillName };
    }
    throw error;
  }
  throw new Error(t("backend.destinationExists"));
}

/** Creates the session folder with the original skill and the versioned record of the configuration. */
async function createSessionDir(config: NormalizedTrain, bundle: SkillBundle): Promise<string> {
  const sessionDir = path.join(app.getPath("userData"), "sessions", stamp());
  await fs.mkdir(path.join(sessionDir, "runs"), { recursive: true });
  await fs.writeFile(path.join(sessionDir, "original.md"), bundle.document);
  await writeSkillTree(path.join(sessionDir, "original-skill"), bundle.files);
  await fs.writeFile(path.join(sessionDir, "request.json"), JSON.stringify(sessionRecord(config), null, 2));
  return sessionDir;
}

/** The summary before anything ran: the original skill is also the best one. */
function initialSummary(config: NormalizedTrain, bundle: SkillBundle, sessionDir: string): SessionSummary {
  return {
    workflow: config.workflow, fineTuned: false, roles: sessionRoles(config),
    originalSkill: bundle.document, bestSkill: bundle.document,
    originalFiles: bundle.files, bestFiles: bundle.files,
    baseline: aggregate([]), best: aggregate([]), steps: [], rejected: [], cancelled: false, sessionDir,
  };
}

/** Writes the best skill and a compact `summary.json` next to the session's other files. */
async function saveSessionResult(sessionDir: string, summary: SessionSummary): Promise<void> {
  await fs.writeFile(path.join(sessionDir, "best.md"), summary.bestSkill);
  await writeSkillTree(path.join(sessionDir, "best-skill"), summary.bestFiles);
  await fs.writeFile(path.join(sessionDir, "summary.json"), JSON.stringify(summarize(summary), null, 2));
}

/** The compact result written to `summary.json`. */
function summarize(summary: SessionSummary): unknown {
  return {
    sessionDir: summary.sessionDir,
    cancelled: summary.cancelled,
    error: summary.error ?? null,
    baseline: summary.baseline,
    best: summary.best,
    accepted: summary.steps.filter((step) => step.accepted).length,
    rejected: summary.rejected.length,
    roles: summary.roles,
    usage: { totals: usageTotals(summary.usage ?? []), runs: summary.usage ?? [] },
  };
}

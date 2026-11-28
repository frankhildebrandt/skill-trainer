import { defaultTranslate, type Translate } from "../shared/i18n";
import { LocalizedError } from "../shared/localized-error";
import path from "node:path";
import fs from "node:fs/promises";
import { efficiencySoft, gateScore } from "../shared/score";
import type { ActivityUpdate } from "../shared/run-log";
import type { RunScore, SkillFile, Trajectory } from "../shared/types";
import type { TokenUsage } from "../shared/usage";
import type { CheckFile } from "./checks";
import { plantChecks } from "./checks";
import { createEmptyRepo, isolateWorkspace, pinChecks, type Isolation } from "./isolate";
import { buildTargetPrompt } from "./prompts";
import { rootedFs } from "./rooted-fs";
import { abortError, throwIfAborted } from "./abort";
import { writeSkillTree } from "./skill-bundle";
import { skillSlug } from "./skill-file";
import { superviseRun } from "./supervise";
import { restoreTestFiles } from "./test-guard";
import { runVerify } from "./verify";

const SKILL_MIRROR = ".cursor/skills";

export interface AgentTrace {
  status: RunScore["status"];
  finalText: string;
  toolCalls: number;
  transcript: string;
  durationMs: number;
  error?: string;
}

/** One agent turn of the target model, independent of the provider that runs it. */
export interface ExecuteRequest {
  cwd: string;
  model: string;
  prompt: string;
  signal: AbortSignal;
  timeoutMs: number;
  settingSources?: Array<"project">;
  /** When set, file tools see only this tree and shell is unavailable. */
  fs?: ReturnType<typeof rootedFs>;
  onActivity?: (update: ActivityUpdate) => void;
  /** Called with the tokens of each finished model call or agent run; may be called several times. */
  onUsage?: (usage: TokenUsage) => void;
}

export interface AttemptRequest {
  translate?: Translate;
  runId: string;
  phase: Trajectory["phase"];
  ground: Trajectory["ground"];
  workspacePath: string;
  runDir: string;
  skill: string;
  files: SkillFile[];
  skillRoot: string;
  skillPath: string;
  taskPrompt: string;
  model: string;
  verifyCommand: string;
  checks?: CheckFile[];
  verifyTimeoutMs: number;
  attemptTimeoutMs: number;
  signal: AbortSignal;
  onActivity?: (update: ActivityUpdate) => void;
  onUsage?: (usage: TokenUsage) => void;
  execute: (input: ExecuteRequest) => Promise<AgentTrace>;
}

/**
 * Runs one agent attempt in a fresh copy (or empty repo) and grades it. Project test
 * files the agent modified or deleted are restored before grading and reported in the
 * summary. A user cancellation throws an AbortError and discards the copy; a timeout
 * or a per-run model failure counts as a failed run. Failed runs keep their copy and
 * any runner state such as the agent store; other runs leave no folder behind.
 */
export async function performAttempt(input: AttemptRequest): Promise<Trajectory> {
  const t: Translate = input.translate ?? defaultTranslate;
  throwIfAborted(input.signal);
  const snapshot = path.join(input.runDir, "workspace");
  const iso =
    input.ground === "empty" ? await createEmptyRepo(snapshot) : await isolateWorkspace(input.workspacePath, snapshot);
  const timed = linkTimeout(input.signal, input.attemptTimeoutMs);
  let keep = false;
  try {
    const placed = await placeSkill(iso.dir, input.files, input.workspacePath, input.skillRoot || input.skillPath);
    if (input.checks?.length) {
      await plantChecks(iso.dir, input.checks);
      await pinChecks(iso);
    }
    const run = await superviseRun(input.execute, {
      cwd: iso.dir,
      model: input.model,
      prompt: buildTargetPrompt({
        skill: input.skill,
        task: input.taskPrompt,
        verifyCommand: input.verifyCommand,
        skillFile: placed.file,
        skillDir: placed.dir,
        emptyRepo: input.ground === "empty",
        authoredChecks: Boolean(input.checks?.length),
      }),
      signal: timed.signal,
      timeoutMs: input.attemptTimeoutMs,
      onActivity: input.onActivity,
      onUsage: input.onUsage,
      settingSources: input.ground === "empty" ? [] : ["project"],
      fs: input.ground === "empty" ? rootedFs(iso.dir) : undefined,
    }, input.signal, t);
    throwIfAborted(input.signal);
    const trace = run.trace;
    const diff = await iso.diff();
    const restored = await restoreTestFiles(iso, [placed.dir.split(path.sep).join("/"), SKILL_MIRROR]);
    if (restored.length > 0) input.onActivity?.({ op: "note", text: t("diagnostics.testsRestored", { files: restored.join(", ") }) });
    if (input.checks?.length) await plantChecks(iso.dir, input.checks);
    const verify = run.skipGrading
      ? { exitCode: null, output: run.skipGrading }
      : await runVerify(input.verifyCommand, iso.dir, input.verifyTimeoutMs, input.signal, t);
    throwIfAborted(input.signal);
    const score = scoreRun(trace, verify.exitCode, verify.output);
    keep = score.hard < 1;
    return {
      runId: input.runId,
      phase: input.phase,
      ground: input.ground,
      taskPrompt: input.taskPrompt,
      score,
      summary: buildSummary(trace, verify.output, diff.stat, diff.patch, restored),
      diffStat: diff.stat,
      keptWorkspace: keep ? iso.dir : null,
      error: trace.error,
    };
  } catch (err) {
    if (input.signal.aborted) throw abortError();
    keep = true;
    throw err;
  } finally {
    timed.clear();
    if (!keep) await discardRun(iso, input.runDir);
  }
}

/** Removes the copy and everything else the run wrote into its folder. */
async function discardRun(iso: Isolation, runDir: string): Promise<void> {
  await iso.cleanup().catch(() => undefined);
  await fs.rm(runDir, { recursive: true, force: true }).catch(() => undefined);
}

export async function placeSkill(
  dest: string,
  files: SkillFile[],
  workspace: string,
  skillRoot: string,
): Promise<{ dir: string; file: string }> {
  const document = files.find((file) => file.path === "SKILL.md")?.text ?? "";
  const slug = skillSlug(document);
  const relativeRoot = path.relative(workspace, skillRoot);
  const inside = relativeRoot.length > 0 && !relativeRoot.startsWith("..") && !path.isAbsolute(relativeRoot);
  const primary = inside ? path.join(dest, relativeRoot) : path.join(dest, ".cursor", "skills", slug);
  const mirror = path.join(dest, ".cursor", "skills", slug);
  for (const root of new Set([primary, mirror])) {
    await assertSkillDestination(dest, root);
    await fs.rm(root, { recursive: true, force: true });
    await writeSkillTree(root, files);
  }
  return {
    dir: path.relative(dest, primary),
    file: path.relative(dest, path.join(primary, "SKILL.md")),
  };
}

async function assertSkillDestination(workspace: string, destination: string): Promise<void> {
  const relative = path.relative(workspace, destination);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    throw new LocalizedError("diagnostics.skillOutsideRun");
  }
  let current = workspace;
  for (const part of relative.split(path.sep)) {
    current = path.join(current, part);
    const stat = await fs.lstat(current).catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (stat?.isSymbolicLink()) throw new LocalizedError("diagnostics.runSkillSymlink");
  }
}

function scoreRun(
  trace: AgentTrace,
  verifyExitCode: number | null,
  verifyOutput: string,
): RunScore {
  const passed = trace.status !== "cancelled" && verifyExitCode === 0;
  const hard = passed ? 1 : 0;
  const soft = efficiencySoft(trace.toolCalls, passed);
  return {
    hard,
    soft,
    gate: gateScore(hard, soft),
    verifyExitCode,
    verifyOutput: verifyOutput.slice(-4000),
    toolCalls: trace.toolCalls,
    durationMs: trace.durationMs,
    status: trace.status,
  };
}

function buildSummary(trace: AgentTrace, verifyOutput: string, stat: string, patch: string, restoredTests: string[]): string {
  return [
    restoredTests.length ? `Restored test files the agent changed or deleted before grading: ${restoredTests.join(", ")}` : "",
    "Verify output:",
    clip(verifyOutput, 2500),
    "Agent:",
    clip(trace.finalText, 1500),
    trace.error ? `Agent error: ${trace.error}` : "",
    "Trace:",
    clip(trace.transcript, 4000),
    "Diff stat:",
    clip(stat, 1500),
    "Diff:",
    clip(patch, 2500),
  ]
    .filter((part) => part.length > 0)
    .join("\n");
}

function clip(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max)}\n…`;
}

function linkTimeout(parent: AbortSignal, timeoutMs: number): { signal: AbortSignal; clear: () => void } {
  const child = new AbortController();
  const timer = setTimeout(() => child.abort(abortError("diagnostics.timeout")), timeoutMs);
  const onParent = () => child.abort(parent.reason);
  if (parent.aborted) child.abort(parent.reason);
  else parent.addEventListener("abort", onParent, { once: true });
  return {
    signal: child.signal,
    clear: () => {
      clearTimeout(timer);
      parent.removeEventListener("abort", onParent);
    },
  };
}

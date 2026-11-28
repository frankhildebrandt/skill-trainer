import path from "node:path";
import { abortError, isAbortError } from "../trainer/abort";
import { CHECK_COMMAND, harvestChecks, writeChecks, type CheckFile } from "../trainer/checks";
import type { NormalizedTrain } from "../trainer/config";
import { isolateWorkspace } from "../trainer/isolate";
import { buildCheckAuthorPrompt } from "../trainer/prompts";
import { providerFor } from "../trainer/providers";
import { t } from "./locale";
import type { Emit } from "./session-events";
import { reportUsage } from "./session-usage";

/** How the runs of a session are graded: a shell command and any checks planted before it runs. */
export interface Grading {
  verifyCommand: string;
  checks: CheckFile[];
}

const AUTHOR_RUN = "testskript";

/** The user's command, or, in agent mode, a check script the target model writes first. */
export async function prepareGrading(config: NormalizedTrain, sessionDir: string, controller: AbortController, emit: Emit): Promise<Grading> {
  if (config.verifyMode !== "agent") return { verifyCommand: config.verifyCommand, checks: [] };
  emit({ type: "phase", phase: "checks" });
  emit({ type: "log", message: t("backend.authoringChecks") });
  const authored = await authorChecks(config, sessionDir, controller, emit);
  return { verifyCommand: authored.command, checks: authored.files };
}

/**
 * Lets the target model write the grading script in a project copy and keeps the harvested
 * checks in the session. It runs on the target model's connection and its tokens count for the target model. A failed attempt keeps its copy for inspection.
 */
async function authorChecks(
  config: NormalizedTrain,
  sessionDir: string,
  controller: AbortController,
  emit: Emit,
): Promise<{ command: string; files: CheckFile[] }> {
  const iso = await isolateWorkspace(config.workspacePath, path.join(sessionDir, "test-author"));
  let keep = false;
  try {
    emit({ type: "run_opened", runId: AUTHOR_RUN, title: t("backend.testScript"), label: { key: "backend.testScript" } });
    const trace = await providerFor(config.target.connection).execute({
      cwd: iso.dir,
      model: config.target.model,
      prompt: buildCheckAuthorPrompt({ task: config.task, emptyGate: config.gateOnEmptyRepo }),
      signal: controller.signal,
      timeoutMs: config.attemptTimeoutMs,
      settingSources: [],
      onActivity: (update) => emit({ type: "run_activity", runId: AUTHOR_RUN, update }),
      onUsage: reportUsage(emit, AUTHOR_RUN, "target"),
    });
    if (controller.signal.aborted || trace.status === "cancelled") throw abortError("backend.cancelled");
    const files = await harvestChecks(iso.dir);
    await writeChecks(path.join(sessionDir, "checks"), files);
    emit({
      type: "log",
      message: t(files.length === 1 ? "backend.checksWrittenOne" : "backend.checksWritten", { count: files.length, command: CHECK_COMMAND }),
    });
    return { command: CHECK_COMMAND, files };
  } catch (err) {
    keep = true;
    if (!isAbortError(err)) emit({ type: "log", message: t("backend.checksKept", { path: iso.dir }) });
    throw err;
  } finally {
    emit({ type: "run_settled", runId: AUTHOR_RUN });
    if (!keep) await iso.cleanup().catch(() => undefined);
  }
}

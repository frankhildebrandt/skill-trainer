import path from "node:path";
import { abortError } from "../trainer/abort";
import { plantChecks } from "../trainer/checks";
import type { NormalizedTrain } from "../trainer/config";
import { createEmptyRepo, isolateWorkspace } from "../trainer/isolate";
import { runVerify } from "../trainer/verify";
import type { Grading } from "./check-author";
import { t } from "./locale";
import type { Emit } from "./session-events";

/**
 * Runs the check once on a fresh copy (or an empty repository for empty-repo gates) and refuses
 * to train when it already passes, because the gate could then not tell a better skill apart.
 */
export async function assertFailingStart(
  config: NormalizedTrain,
  grading: Grading,
  sessionDir: string,
  controller: AbortController,
  emit: Emit,
): Promise<void> {
  const preflightDir = path.join(sessionDir, "preflight");
  const preflight = config.gateOnEmptyRepo
    ? await createEmptyRepo(preflightDir)
    : await isolateWorkspace(config.workspacePath, preflightDir);
  try {
    if (grading.checks.length > 0) await plantChecks(preflight.dir, grading.checks);
    const result = await runVerify(grading.verifyCommand, preflight.dir, config.verifyTimeoutMs, controller.signal, t);
    if (controller.signal.aborted) throw abortError("backend.cancelled");
    if (result.exitCode === 0) {
      throw new Error(t(config.gateOnEmptyRepo ? "backend.alreadyPassesEmpty" : "backend.alreadyPasses"));
    }
    const code = result.exitCode ?? t("backend.noExitCode");
    emit({ type: "log", message: t(config.gateOnEmptyRepo ? "backend.emptyReady" : "backend.preflightReady", { code }) });
  } finally {
    await preflight.cleanup();
  }
}

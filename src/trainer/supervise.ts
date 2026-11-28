import type { Translate } from "../shared/i18n";
import { localizedMessage } from "../shared/localized-error";
import type { AgentTrace, ExecuteRequest } from "./attempt";
import { isRunFailure } from "./run-failure";

export interface SupervisedRun {
  trace: AgentTrace;
  /** Set when grading must be skipped; the localized reason becomes the verify output. */
  skipGrading?: string;
}

/**
 * Executes the agent and folds outcomes that end only this run into its trace: a
 * timeout or a per-run model failure becomes a failed run, and a run cancelled by
 * its runner is not graded. User cancellation and other errors propagate.
 */
export async function superviseRun(
  execute: (input: ExecuteRequest) => Promise<AgentTrace>,
  request: ExecuteRequest,
  userSignal: AbortSignal,
  t: Translate,
): Promise<SupervisedRun> {
  const started = Date.now();
  try {
    const trace = await execute(request);
    if (userSignal.aborted || trace.status !== "cancelled") return { trace };
    if (!request.signal.aborted) return { trace, skipGrading: t("diagnostics.runCancelledCheck") };
    return failed(trace, t("diagnostics.runTimedOut"));
  } catch (err) {
    if (userSignal.aborted) throw err;
    const empty: AgentTrace = { status: "error", finalText: "", toolCalls: 0, transcript: "", durationMs: Date.now() - started };
    if (request.signal.aborted) return failed(empty, t("diagnostics.runTimedOut"));
    if (isRunFailure(err)) return failed(empty, localizedMessage(err, t));
    throw err;
  }
}

function failed(trace: AgentTrace, reason: string): SupervisedRun {
  return { trace: { ...trace, status: "error", error: trace.error ?? reason }, skipGrading: reason };
}

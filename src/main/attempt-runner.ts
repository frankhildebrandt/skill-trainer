import path from "node:path";
import type { Trajectory } from "../shared/types";
import { performAttempt } from "../trainer/attempt";
import type { NormalizedTrain } from "../trainer/config";
import type { AttemptCall } from "../trainer/loop";
import { providerFor } from "../trainer/providers";
import type { Grading } from "./check-author";
import { explain } from "./errors";
import { t } from "./locale";
import type { Emit } from "./session-events";
import { reportUsage } from "./session-usage";

/**
 * The attempt runner for one session. Each attempt gets a numbered agent tab such as `train-3`
 * and its own folder under `runs/`; it runs on the target model's connection and its tokens count for
 * the target model. A failed attempt is still
 * reported as a finished, failed run before the error propagates.
 */
export function sessionAttempts(config: NormalizedTrain, grading: Grading, sessionDir: string, emit: Emit): (input: AttemptCall) => Promise<Trajectory> {
  const execute = providerFor(config.target.connection).execute;
  let counter = 0;
  return async (input) => {
    const runId = `${input.phase}-${++counter}`;
    emit({ type: "run_started", run: { runId, phase: input.phase, ground: input.ground, taskPrompt: input.taskPrompt } });
    try {
      const trajectory = await performAttempt({
        translate: t,
        runId,
        phase: input.phase,
        ground: input.ground,
        workspacePath: config.workspacePath,
        runDir: path.join(sessionDir, "runs", runId),
        skill: input.skill,
        files: input.files,
        skillRoot: input.skillRoot,
        skillPath: config.skillPath,
        taskPrompt: input.taskPrompt,
        model: input.model,
        verifyCommand: grading.verifyCommand,
        checks: grading.checks,
        verifyTimeoutMs: config.verifyTimeoutMs,
        attemptTimeoutMs: config.attemptTimeoutMs,
        signal: input.signal,
        onActivity: (update) => emit({ type: "run_activity", runId, update }),
        onUsage: reportUsage(emit, runId, "target"),
        execute,
      });
      emit({ type: "run_activity", runId, update: { op: "note", text: runResultNote(trajectory) } });
      emit({ type: "run_finished", run: trajectory });
      return trajectory;
    } catch (err) {
      const message = explain(err).message;
      emit({ type: "run_activity", runId, update: { op: "note", text: message } });
      emit({ type: "run_finished", run: failedTrajectory(runId, input, message) });
      throw err;
    }
  };
}

/** Closing note of a graded attempt: exit code, tool calls and pass or fail. */
function runResultNote(trajectory: Trajectory): string {
  const { score } = trajectory;
  return t("backend.runResult", { code: score.verifyExitCode ?? "—", tools: score.toolCalls, result: t(score.hard >= 1 ? "backend.pass" : "backend.fail") });
}

/** The trajectory shown for an attempt that ended with an error instead of a score. */
function failedTrajectory(runId: string, input: AttemptCall, message: string): Trajectory {
  return {
    runId,
    phase: input.phase,
    ground: input.ground,
    taskPrompt: input.taskPrompt,
    score: { hard: 0, soft: 0, gate: 0, verifyExitCode: null, verifyOutput: message, toolCalls: 0, durationMs: 0, status: "error" },
    summary: message,
    diffStat: "",
    keptWorkspace: null,
    error: message,
  };
}

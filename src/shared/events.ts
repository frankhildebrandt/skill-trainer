import type { ActivityUpdate } from "./run-log";
import type { AttemptGround, LocalizedLabel, SessionSummary, StepRecord, TrainingResult, Trajectory } from "./types";
import type { TokenUsage, UsageRole } from "./usage";
import type { DraftWorkflow } from "./workflow";

/** A numbered phase of one optimization step, such as `train:2`. */
export type StepPhase = `${"train" | "optimize" | "gate"}:${string}`;

/** What a running session is doing, as announced by `phase` events. */
export type SessionPhase = DraftWorkflow | "checks" | "preflight" | "baseline" | "slow" | "final" | StepPhase;

/** Everything a session reports to the renderer while it runs. */
export type TrainerEvent =
  | { type: "log"; message: string }
  | { type: "phase"; phase: SessionPhase }
  | { type: "run_started"; run: { runId: string; phase: Trajectory["phase"]; ground: AttemptGround; taskPrompt: string } }
  /** Names an agent that is not an attempt, such as an optimizer or the check author; a label is translated in the UI language. */
  | { type: "run_opened"; runId: string; title: string; label?: LocalizedLabel }
  | { type: "run_activity"; runId: string; update: ActivityUpdate }
  /** Ends an agent that has no trajectory, optionally with a closing note. */
  | { type: "run_settled"; runId: string; update?: ActivityUpdate }
  | { type: "run_finished"; run: Trajectory }
  /** Tokens of one model call or agent run; an agent can report several times, for example on a retry. */
  | { type: "run_usage"; runId: string; role: UsageRole; usage: TokenUsage }
  | { type: "step"; step: StepRecord }
  | { type: "done"; summary: SessionSummary }
  | { type: "error"; message: string };

/** Events of the training loop, whose final summary does not know the surrounding workflow yet. */
export type LoopEvent = Exclude<TrainerEvent, { type: "done" }> | { type: "done"; summary: TrainingResult };

/** A trainer event tagged for one global training tab. */
export type SessionEvent = TrainerEvent & { sessionId: string };

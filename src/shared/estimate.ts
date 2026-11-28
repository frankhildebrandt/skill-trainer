export interface RunEstimate {
  attempts: number;
  optimizer: number;
}

/**
 * Upper bound of agent runs: one baseline of `selectionRepeats`, the training batches,
 * and per paired comparison (each step gate, the slow-update gate and the final
 * measurement) `selectionRepeats` runs for each of its two arms.
 */
export function estimateRuns(input: {
  steps: number;
  trainBatch: number;
  selectionRepeats: number;
  slowUpdate: boolean;
}): RunEstimate {
  const pairedComparisons = input.steps + (input.slowUpdate ? 1 : 0) + 1;
  return {
    attempts: input.selectionRepeats * (1 + 2 * pairedComparisons) + input.steps * input.trainBatch,
    optimizer: input.steps + (input.slowUpdate ? 1 : 0),
  };
}

/** Cosine decay from `max` down to 1 across the step index. */
export function learningRateAt(max: number, step: number, steps: number): number {
  const cap = Math.max(1, Math.round(max));
  if (steps <= 1) return cap;
  const t = step / (steps - 1);
  const cosine = 0.5 * (1 + Math.cos(Math.PI * t));
  return Math.max(1, Math.round(cap * cosine));
}

/** Agent calls of a whole session, split into what the settings panel shows. */
export interface SessionEstimate extends RunEstimate {
  /** The check-author run in agent verification mode. */
  checks: number;
  total: number;
}

/**
 * Upper bound of agent calls for a session: fine-tuning runs and optimizer calls when the
 * session fine-tunes, one check-author run in agent mode, and one draft for create and pretrain.
 */
export function estimateSession(input: {
  workflow: "train" | "pretrain" | "create";
  trainAfterDraft: boolean;
  verifyMode: "command" | "agent";
  steps: number;
  trainBatch: number;
  selectionRepeats: number;
  slowUpdate: boolean;
}): SessionEstimate {
  const draft = input.workflow !== "train";
  const fineTune = !draft || input.trainAfterDraft;
  const train = fineTune ? estimateRuns(input) : { attempts: 0, optimizer: 0 };
  const checks = fineTune && input.verifyMode === "agent" ? 1 : 0;
  const optimizer = train.optimizer + (draft ? 1 : 0);
  return { attempts: train.attempts, checks, optimizer, total: train.attempts + checks + optimizer };
}

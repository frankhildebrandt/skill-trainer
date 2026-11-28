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

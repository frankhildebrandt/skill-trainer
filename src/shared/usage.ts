/**
 * Token usage of one or more model calls, normalized across providers. `costUsd` is present
 * only when the provider itself reported a cost; Skill Trainer never prices tokens itself.
 */
export interface TokenUsage {
  /** Every prompt token, including those read from or written to a cache. */
  inputTokens: number;
  /** The part of `inputTokens` that was read from a prompt cache. */
  cachedInputTokens: number;
  /** Completion tokens, including any reasoning tokens. */
  outputTokens: number;
  costUsd?: number;
}

/** Who made a model call: the trained target model or the optimizer that edits the skill. */
export type UsageRole = "target" | "optimizer";

/** The usage of one agent of a session, such as `train-3` or `optimizer-1`. */
export interface RunUsage {
  runId: string;
  role: UsageRole;
  usage: TokenUsage;
}

/** Session sums per role and overall; a key is absent when nothing reported usage for it. */
export type UsageTotals = Partial<Record<UsageRole | "total", TokenUsage>>;

/**
 * Adds two usages. The sum keeps a cost only when both sides reported one, so a partial sum
 * is never shown as the full price.
 */
export function addUsage(sum: TokenUsage | undefined, next: TokenUsage): TokenUsage {
  if (!sum) return next;
  const cost = sum.costUsd !== undefined && next.costUsd !== undefined ? { costUsd: sum.costUsd + next.costUsd } : {};
  return {
    inputTokens: sum.inputTokens + next.inputTokens,
    cachedInputTokens: sum.cachedInputTokens + next.cachedInputTokens,
    outputTokens: sum.outputTokens + next.outputTokens,
    ...cost,
  };
}

/** Adds a report to the session's runs; repeated reports of one run, such as retries, are merged. */
export function recordUsage(runs: readonly RunUsage[], entry: RunUsage): RunUsage[] {
  const index = runs.findIndex((run) => run.runId === entry.runId);
  if (index < 0) return [...runs, entry];
  return runs.map((run, at) => (at === index ? { ...run, usage: addUsage(run.usage, entry.usage) } : run));
}

/** Sums the runs per role and for the whole session. */
export function usageTotals(runs: readonly RunUsage[]): UsageTotals {
  const totals: UsageTotals = {};
  for (const run of runs) {
    totals[run.role] = addUsage(totals[run.role], run.usage);
    totals.total = addUsage(totals.total, run.usage);
  }
  return totals;
}

/** Input plus output tokens. */
export function totalTokens(usage: TokenUsage): number {
  return usage.inputTokens + usage.outputTokens;
}

/** True for a finite, non-negative number, as token counts and costs must be. */
export function isTokenCount(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

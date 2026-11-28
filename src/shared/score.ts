import type { AggregateScore, RunScore } from "./types";

/** Display weights only. Gate decisions use `compareScores`. */
export const HARD_WEIGHT = 0.85;
export const SOFT_WEIGHT = 0.15;

/** Share of tool calls a candidate must save per passing run before efficiency counts. */
export const TOOL_CALL_MARGIN = 0.1;

export function efficiencySoft(toolCalls: number, passed: boolean): number {
  if (!passed) return 0;
  return 1 / (1 + finiteCalls(toolCalls) / 8);
}

/** Blends pass rate and efficiency into one number for bars and labels. */
export function gateScore(hard: number, soft: number): number {
  return HARD_WEIGHT * hard + SOFT_WEIGHT * soft;
}

/** Averages a batch; `toolCalls` is the mean over passing runs only. */
export function aggregate(runs: Array<Pick<RunScore, "hard" | "soft" | "gate" | "toolCalls">>): AggregateScore {
  if (runs.length === 0) {
    return { gate: 0, hard: 0, soft: 0, runs: 0, passes: 0, toolCalls: 0 };
  }
  const n = runs.length;
  const passing = runs.filter((run) => run.hard >= 1);
  return {
    gate: sum(runs.map((run) => run.gate)) / n,
    hard: sum(runs.map((run) => run.hard)) / n,
    soft: sum(runs.map((run) => run.soft)) / n,
    runs: n,
    passes: passing.length,
    toolCalls: passing.length ? sum(passing.map((run) => finiteCalls(run.toolCalls))) / passing.length : 0,
  };
}

/**
 * Ranks two measurements lexicographically: a higher pass rate always wins; on equal
 * pass rates the arm whose passing runs need clearly fewer tool calls wins. Positive
 * when `a` is better, negative when `b` is better, zero for a tie.
 */
export function compareScores(a: AggregateScore, b: AggregateScore): number {
  const passes = a.passes * b.runs - b.passes * a.runs;
  if (passes !== 0) return passes;
  if (a.passes === 0) return 0;
  if (clearlyLeaner(a, b)) return 1;
  if (clearlyLeaner(b, a)) return -1;
  return 0;
}

/** Ties stay put. A candidate has to be strictly better than the incumbent. */
export function isImprovement(candidate: AggregateScore, incumbent: AggregateScore): boolean {
  return compareScores(candidate, incumbent) > 0;
}

function clearlyLeaner(a: AggregateScore, b: AggregateScore): boolean {
  return a.toolCalls < b.toolCalls * (1 - TOOL_CALL_MARGIN) - 1e-9;
}

function finiteCalls(toolCalls: number): number {
  return Number.isFinite(toolCalls) && toolCalls > 0 ? toolCalls : 0;
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

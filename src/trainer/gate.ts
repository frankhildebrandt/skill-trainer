import type { Translate } from "../shared/i18n";
import { aggregate, isImprovement } from "../shared/score";
import type { AggregateScore, Trajectory } from "../shared/types";
import { runBatch, type Variant } from "./batch";
import type { TrainerDeps, TrainLoopConfig } from "./loop";
import type { TaskSpec } from "./tasks";

export interface GateOutcome {
  /** Fresh measurement of the incumbent in this gate. */
  before: AggregateScore;
  /** Fresh measurement of the candidate in this gate. */
  after: AggregateScore;
  candidateRuns: Trajectory[];
  accepted: boolean;
}

/**
 * Measures incumbent and candidate side by side with one fresh run each per task,
 * interleaved so both arms share the same conditions. Accepts only a candidate that
 * is strictly better lexicographically; ties reject. Cancellation throws, so an
 * interrupted gate is never mistaken for a rejection.
 */
export async function pairedGate(
  config: TrainLoopConfig,
  deps: TrainerDeps,
  tasks: TaskSpec[],
  phase: Trajectory["phase"],
  incumbent: Variant,
  candidate: Variant,
): Promise<GateOutcome> {
  const jobs = tasks.flatMap((task) => [{ task, variant: incumbent }, { task, variant: candidate }]);
  const runs = await runBatch(config, deps, jobs, phase);
  const incumbentRuns = runs.filter((_, index) => index % 2 === 0);
  const candidateRuns = runs.filter((_, index) => index % 2 === 1);
  const before = aggregate(incumbentRuns.map((run) => run.score));
  const after = aggregate(candidateRuns.map((run) => run.score));
  return { before, after, candidateRuns, accepted: isImprovement(after, before) };
}

/** Localized "candidate x/n vs incumbent y/n" line for logs. */
export function describeComparison(gate: Pick<GateOutcome, "before" | "after">, t: Translate): string {
  return t("trainer.comparison", {
    candidate: gate.after.passes,
    incumbent: gate.before.passes,
    runs: gate.after.runs,
    candidateTools: gate.after.toolCalls.toFixed(1),
    incumbentTools: gate.before.toolCalls.toFixed(1),
  });
}

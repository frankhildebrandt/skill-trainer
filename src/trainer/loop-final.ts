import { describeComparison, pairedGate } from "./gate";
import type { LoopRun } from "./loop-run";

/**
 * Re-measures the original and the best skill side by side, so the reported baseline and best
 * scores come from the same conditions.
 */
export async function measureFinal(run: LoopRun): Promise<void> {
  const { config, deps, t, tasks } = run;
  deps.emit({ type: "phase", phase: "final" });
  deps.emit({ type: "log", message: t("trainer.finalStart", { count: tasks.selection.length }) });
  const final = await pairedGate(config, deps, tasks.selection, "final", run.original, run.current);
  run.baseline = final.before;
  run.best = final.after;
  deps.emit({ type: "log", message: t("trainer.final", { comparison: describeComparison(final, t) }) });
}

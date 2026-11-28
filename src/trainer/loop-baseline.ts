import { aggregate } from "../shared/score";
import { jobsFor, runBatch } from "./batch";
import { recordStep, logForGround, type LoopRun } from "./loop-run";

/** Measures the original skill on every selection task; the result is step 0 and the first incumbent score. */
export async function measureBaseline(run: LoopRun): Promise<void> {
  const { config, deps, t, tasks } = run;
  deps.emit({ type: "phase", phase: "baseline" });
  logForGround(run, "trainer.baselineEmpty", "trainer.baseline", { count: tasks.selection.length });
  const baselineRuns = await runBatch(config, deps, jobsFor(tasks.selection, run.current), "baseline");
  run.baseline = aggregate(baselineRuns.map((attempt) => attempt.score));
  run.currentScore = run.baseline;
  run.best = run.baseline;
  recordStep(run, {
    index: 0,
    kind: "baseline",
    reasoning: t("trainer.originalSkill"),
    applied: [],
    skipped: [],
    selectionBefore: run.baseline,
    selectionAfter: run.baseline,
    accepted: false,
    skill: run.current.skill,
  });
}

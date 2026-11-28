import { learningRateAt } from "../shared/estimate";
import { throwIfAborted } from "./abort";
import { jobsFor, runBatch } from "./batch";
import { applyProposal } from "./candidate";
import { describeComparison } from "./gate";
import { gateCandidate, logForGround, proposeFrom, recordStep, type LoopRun } from "./loop-run";

/**
 * One optimization step: fresh training runs of the incumbent, one optimizer proposal at the
 * step's learning rate, and a paired gate of the resulting candidate. A proposal without any
 * applicable edit is recorded and skips the gate.
 */
export async function runTrainingStep(run: LoopRun, step: number): Promise<void> {
  const { config, deps, t, tasks } = run;
  throwIfAborted(config.signal);
  const rate = learningRateAt(config.learningRate, step, config.steps);
  const label = String(step + 1);
  deps.emit({ type: "phase", phase: `train:${label}` });
  logForGround(run, "trainer.trainingEmpty", "trainer.training", { step: label, count: tasks.train.length });
  const trainRuns = await runBatch(config, deps, jobsFor(tasks.train, run.current), "train");
  run.lastTrain = trainRuns;

  deps.emit({ type: "phase", phase: `optimize:${label}` });
  const proposal = await proposeFrom(run, "step", rate, trainRuns);
  const report = applyProposal({ skill: run.current.skill, files: run.current.files, proposal, learningRate: rate, budget: config.budget, translate: t });
  if (report.applied.length === 0 && report.appliedFiles.length === 0) {
    recordStep(run, {
      index: step + 1,
      kind: "step",
      reasoning: proposal.reasoning || t("trainer.noApplicableEdit"),
      applied: [],
      appliedFiles: [],
      skipped: report.skipped,
      selectionBefore: run.currentScore,
      selectionAfter: null,
      accepted: false,
      skill: run.current.skill,
    });
    deps.emit({ type: "log", message: t("trainer.skipGate", { step: label }) });
    return;
  }

  deps.emit({ type: "phase", phase: `gate:${label}` });
  logForGround(run, "trainer.gateEmpty", "trainer.gate", { step: label, count: tasks.selection.length });
  const outcome = await gateCandidate(run, "gate", { skill: report.skill, files: report.files }, { edits: report.applied, fileEdits: report.appliedFiles, reasoning: proposal.reasoning });
  deps.emit({
    type: "log",
    message: t(outcome.accepted ? "trainer.accepted" : "trainer.rejected", { step: label, comparison: describeComparison(outcome, t) }),
  });
  recordStep(run, {
    index: step + 1,
    kind: "step",
    reasoning: proposal.reasoning,
    applied: report.applied,
    appliedFiles: report.appliedFiles,
    skipped: report.skipped,
    selectionBefore: outcome.before,
    selectionAfter: outcome.after,
    accepted: outcome.accepted,
    skill: run.current.skill,
  });
}

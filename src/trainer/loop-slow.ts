import type { SkillEdit } from "../shared/types";
import { throwIfAborted } from "./abort";
import { applyProposal } from "./candidate";
import { describeComparison } from "./gate";
import type { Proposal } from "./json";
import { gateCandidate, proposeFrom, recordStep, type LoopRun } from "./loop-run";

/**
 * The slow update after the last step: the optimizer distills a durable lesson from the last
 * training runs at full learning rate, and the result goes through the same paired gate.
 */
export async function runSlowUpdate(run: LoopRun): Promise<void> {
  const { config, deps, t } = run;
  throwIfAborted(config.signal);
  deps.emit({ type: "phase", phase: "slow" });
  const proposal = await proposeFrom(run, "slow", 1, run.lastTrain);
  const report = applyProposal({ skill: run.current.skill, files: run.current.files, proposal, learningRate: 1, budget: config.budget, slow: true, translate: t });
  const index = config.steps + 1;
  if (report.skill === run.current.skill && report.appliedFiles.length === 0) {
    recordStep(run, {
      index,
      kind: "slow",
      reasoning: proposal.reasoning || t("trainer.emptySlow"),
      applied: [],
      skipped: report.skipped,
      selectionBefore: run.currentScore,
      selectionAfter: null,
      accepted: false,
      skill: run.current.skill,
    });
    return;
  }
  const tried = withSlowRegion(report.applied, proposal);
  const outcome = await gateCandidate(run, "slow", { skill: report.skill, files: report.files }, { edits: tried, fileEdits: report.appliedFiles, reasoning: proposal.reasoning });
  recordStep(run, {
    index,
    kind: "slow",
    reasoning: proposal.reasoning,
    applied: tried,
    appliedFiles: report.appliedFiles,
    skipped: report.skipped,
    selectionBefore: outcome.before,
    selectionAfter: outcome.after,
    accepted: outcome.accepted,
    skill: run.current.skill,
  });
  deps.emit({
    type: "log",
    message: t(outcome.accepted ? "trainer.slowAccepted" : "trainer.slowRejected", { comparison: describeComparison(outcome, t) }),
  });
}

/** The applied edits plus the slow region, shown as one appended edit, for the step record. */
function withSlowRegion(applied: SkillEdit[], proposal: Proposal): SkillEdit[] {
  if (!proposal.slow) return applied;
  return [...applied, { op: "append", target: "", content: proposal.slow, why: "slow region" }];
}

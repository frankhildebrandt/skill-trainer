import { localizedMessage } from "../shared/localized-error";
import { translate, type Translate } from "../shared/i18n";
import { learningRateAt } from "../shared/estimate";
import { aggregate } from "../shared/score";
import type {
  AggregateScore,
  OptimizerBudget,
  Rejection,
  SessionSummary,
  SkillFile,
  StepRecord,
  TrainerEvent,
  Trajectory,
} from "../shared/types";
import { applyProposal } from "./candidate";
import { withDocument } from "./skill-bundle";
import type { Proposal } from "./json";
import { isAbortError, throwIfAborted } from "./abort";
import { jobsFor, runBatch, type Variant } from "./batch";
import { describeComparison, pairedGate, type GateOutcome } from "./gate";
import { buildTasks } from "./tasks";

export interface AttemptCall {
  phase: Trajectory["phase"];
  ground: Trajectory["ground"];
  skill: string;
  files: SkillFile[];
  skillRoot: string;
  taskPrompt: string;
  model: string;
  signal: AbortSignal;
}

export interface ProposeCall {
  skill: string;
  kind: "step" | "slow" | "create" | "pretrain";
  budget?: OptimizerBudget;
  skillBrief?: string;
  learningRate: number;
  train: Trajectory[];
  rejected: Rejection[];
  files: SkillFile[];
  emptyGate: boolean;
  skillScope: "general" | "specific";
  auftrag: string;
  /** Project the create and pretrain drafter must read before it designs the skill. */
  workspacePath?: string;
  signal: AbortSignal;
}

export interface TrainerDeps {
  translate?: Translate;
  runAttempt: (input: AttemptCall) => Promise<Trajectory>;
  propose: (input: ProposeCall) => Promise<Proposal>;
  emit: (event: TrainerEvent) => void;
}

export interface TrainLoopConfig {
  budget?: OptimizerBudget;
  skill: string;
  auftrag: string;
  extraTasks: string[];
  targetModel: string;
  steps: number;
  trainBatch: number;
  selectionRepeats: number;
  concurrency: number;
  learningRate: number;
  slowUpdate: boolean;
  gateOnEmptyRepo: boolean;
  skillScope?: "general" | "specific";
  skillBrief?: string;
  files?: SkillFile[];
  skillRoot?: string;
  signal: AbortSignal;
  sessionDir: string;
}

/**
 * Runs the SkillOpt loop: baseline, then per step training runs, one optimizer
 * proposal and a paired gate against the incumbent; optionally a gated slow update.
 * When any candidate was accepted, a final paired measurement of original and best
 * skill supplies the reported baseline and best scores.
 */
export async function trainSkill(config: TrainLoopConfig, deps: TrainerDeps): Promise<SessionSummary> {
  const t: Translate = deps.translate ?? ((key, values) => translate("de", key, values));
  const original: Variant = { skill: config.skill, files: withDocument(config.files ?? [], config.skill) };
  let current = original;
  let cancelled = false;
  let error: string | undefined;
  const rejected: Rejection[] = [];
  const steps: StepRecord[] = [];
  const tasks = buildTasks(config.auftrag, config.extraTasks, config.trainBatch, config.selectionRepeats);
  let currentScore: AggregateScore = aggregate([]);
  let baseline = currentScore;
  let best = currentScore;
  let lastTrain: Trajectory[] = [];

  const finish = (): SessionSummary => {
    const summary: SessionSummary = {
      originalSkill: original.skill,
      bestSkill: current.skill,
      originalFiles: original.files,
      bestFiles: current.files,
      baseline,
      best,
      steps,
      rejected,
      cancelled,
      error,
      sessionDir: config.sessionDir,
    };
    deps.emit({ type: "done", summary });
    return summary;
  };

  const record = (step: StepRecord) => {
    steps.push(step);
    deps.emit({ type: "step", step });
  };

  const gate = async (
    phase: Trajectory["phase"],
    candidate: Variant,
    attempt: Pick<Rejection, "edits" | "fileEdits" | "reasoning">,
  ): Promise<GateOutcome> => {
    const outcome = await pairedGate(config, deps, tasks.selection, phase, current, candidate);
    if (outcome.accepted) {
      current = candidate;
      best = outcome.after;
    } else {
      rejected.push({ ...attempt, before: outcome.before, after: outcome.after, gateRuns: outcome.candidateRuns });
    }
    currentScore = outcome.accepted ? outcome.after : outcome.before;
    return outcome;
  };

  const propose = (kind: "step" | "slow", learningRate: number, train: Trajectory[]) =>
    deps.propose({
      skill: current.skill,
      kind,
      learningRate,
      budget: config.budget,
      train,
      rejected,
      files: current.files,
      emptyGate: config.gateOnEmptyRepo,
      skillScope: config.skillScope ?? "general",
      skillBrief: config.skillBrief,
      auftrag: config.auftrag,
      signal: config.signal,
    });

  try {
    deps.emit({ type: "phase", phase: "baseline" });
    deps.emit({
      type: "log",
      message: config.gateOnEmptyRepo
        ? t("trainer.baselineEmpty", { count: tasks.selection.length })
        : t("trainer.baseline", { count: tasks.selection.length }),
    });
    const baselineRuns = await runBatch(config, deps, jobsFor(tasks.selection, current), "baseline");
    baseline = aggregate(baselineRuns.map((run) => run.score));
    currentScore = baseline;
    best = baseline;
    record({
      index: 0,
      kind: "baseline",
      reasoning: t("trainer.originalSkill"),
      applied: [],
      skipped: [],
      selectionBefore: baseline,
      selectionAfter: baseline,
      accepted: false,
      skill: current.skill,
    });

    for (let step = 0; step < config.steps; step += 1) {
      throwIfAborted(config.signal);
      const rate = learningRateAt(config.learningRate, step, config.steps);
      const label = String(step + 1);
      deps.emit({ type: "phase", phase: `train:${label}` });
      deps.emit({
        type: "log",
        message: config.gateOnEmptyRepo
          ? t("trainer.trainingEmpty", { step: label, count: tasks.train.length })
          : t("trainer.training", { step: label, count: tasks.train.length }),
      });
      const trainRuns = await runBatch(config, deps, jobsFor(tasks.train, current), "train");
      lastTrain = trainRuns;

      deps.emit({ type: "phase", phase: `optimize:${label}` });
      const proposal = await propose("step", rate, trainRuns);
      const report = applyProposal({ skill: current.skill, files: current.files, proposal, learningRate: rate, budget: config.budget, translate: t });
      if (report.applied.length === 0 && report.appliedFiles.length === 0) {
        record({
          index: step + 1,
          kind: "step",
          reasoning: proposal.reasoning || t("trainer.noApplicableEdit"),
          applied: [],
          appliedFiles: [],
          skipped: report.skipped,
          selectionBefore: currentScore,
          selectionAfter: null,
          accepted: false,
          skill: current.skill,
        });
        deps.emit({ type: "log", message: t("trainer.skipGate", { step: label }) });
        continue;
      }

      deps.emit({ type: "phase", phase: `gate:${label}` });
      deps.emit({
        type: "log",
        message: config.gateOnEmptyRepo
          ? t("trainer.gateEmpty", { step: label, count: tasks.selection.length })
          : t("trainer.gate", { step: label, count: tasks.selection.length }),
      });
      const outcome = await gate("gate", { skill: report.skill, files: report.files }, { edits: report.applied, fileEdits: report.appliedFiles, reasoning: proposal.reasoning });
      deps.emit({
        type: "log",
        message: t(outcome.accepted ? "trainer.accepted" : "trainer.rejected", { step: label, comparison: describeComparison(outcome, t) }),
      });
      record({
        index: step + 1,
        kind: "step",
        reasoning: proposal.reasoning,
        applied: report.applied,
        appliedFiles: report.appliedFiles,
        skipped: report.skipped,
        selectionBefore: outcome.before,
        selectionAfter: outcome.after,
        accepted: outcome.accepted,
        skill: current.skill,
      });
    }

    if (config.slowUpdate && lastTrain.length > 0) {
      throwIfAborted(config.signal);
      deps.emit({ type: "phase", phase: "slow" });
      const proposal = await propose("slow", 1, lastTrain);
      const report = applyProposal({ skill: current.skill, files: current.files, proposal, learningRate: 1, budget: config.budget, slow: true, translate: t });
      if (report.skill === current.skill && report.appliedFiles.length === 0) {
        record({
          index: config.steps + 1,
          kind: "slow",
          reasoning: proposal.reasoning || t("trainer.emptySlow"),
          applied: [],
          skipped: report.skipped,
          selectionBefore: currentScore,
          selectionAfter: null,
          accepted: false,
          skill: current.skill,
        });
      } else {
        const tried = proposal.slow
          ? [...report.applied, { op: "append" as const, target: "", content: proposal.slow, why: "slow region" }]
          : report.applied;
        const outcome = await gate("slow", { skill: report.skill, files: report.files }, { edits: tried, fileEdits: report.appliedFiles, reasoning: proposal.reasoning });
        record({
          index: config.steps + 1,
          kind: "slow",
          reasoning: proposal.reasoning,
          applied: tried,
          appliedFiles: report.appliedFiles,
          skipped: report.skipped,
          selectionBefore: outcome.before,
          selectionAfter: outcome.after,
          accepted: outcome.accepted,
          skill: current.skill,
        });
        deps.emit({
          type: "log",
          message: t(outcome.accepted ? "trainer.slowAccepted" : "trainer.slowRejected", { comparison: describeComparison(outcome, t) }),
        });
      }
    }

    if (current !== original) {
      deps.emit({ type: "phase", phase: "final" });
      deps.emit({ type: "log", message: t("trainer.finalStart", { count: tasks.selection.length }) });
      const final = await pairedGate(config, deps, tasks.selection, "final", original, current);
      baseline = final.before;
      best = final.after;
      deps.emit({ type: "log", message: t("trainer.final", { comparison: describeComparison(final, t) }) });
    }
  } catch (err) {
    if (isAbortError(err) || config.signal.aborted) {
      cancelled = true;
      deps.emit({ type: "log", message: t("trainer.cancelledBest") });
    } else {
      error = localizedMessage(err, t);
      deps.emit({ type: "error", message: error });
    }
  }

  return finish();
}

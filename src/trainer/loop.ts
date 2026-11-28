import { localizedMessage } from "../shared/localized-error";
import type { Translate } from "../shared/i18n";
import type { LoopEvent, OptimizerBudget, ProposalKind, Rejection, SkillFile, TrainingResult, Trajectory } from "../shared/types";
import { isAbortError } from "./abort";
import type { Proposal } from "./json";
import { measureBaseline } from "./loop-baseline";
import { measureFinal } from "./loop-final";
import { finishLoop, startLoopRun, type LoopRun } from "./loop-run";
import { runSlowUpdate } from "./loop-slow";
import { runTrainingStep } from "./loop-step";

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
  kind: ProposalKind;
  budget?: OptimizerBudget;
  skillBrief?: string;
  learningRate: number;
  train: Trajectory[];
  rejected: Rejection[];
  files: SkillFile[];
  emptyGate: boolean;
  skillScope: "general" | "specific";
  task: string;
  /** Project the create and pretrain drafter must read before it designs the skill. */
  workspacePath?: string;
  signal: AbortSignal;
}

export interface TrainerDeps {
  translate?: Translate;
  runAttempt: (input: AttemptCall) => Promise<Trajectory>;
  propose: (input: ProposeCall) => Promise<Proposal>;
  emit: (event: LoopEvent) => void;
}

export interface TrainLoopConfig {
  budget?: OptimizerBudget;
  skill: string;
  task: string;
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
 * skill supplies the reported baseline and best scores. Cancellation and errors end
 * the loop early but still return the best skill so far.
 */
export async function trainSkill(config: TrainLoopConfig, deps: TrainerDeps): Promise<TrainingResult> {
  const run = startLoopRun(config, deps);
  try {
    await measureBaseline(run);
    for (let step = 0; step < config.steps; step += 1) await runTrainingStep(run, step);
    if (config.slowUpdate && run.lastTrain.length > 0) await runSlowUpdate(run);
    if (run.current !== run.original) await measureFinal(run);
  } catch (err) {
    return finishLoop(run, stopReason(run, err));
  }
  return finishLoop(run, { cancelled: false });
}

/** Reports why the loop stopped early: a cancellation keeps the best skill, any other error is shown. */
function stopReason(run: LoopRun, err: unknown): { cancelled: boolean; error?: string } {
  if (isAbortError(err) || run.config.signal.aborted) {
    run.deps.emit({ type: "log", message: run.t("trainer.cancelledBest") });
    return { cancelled: true };
  }
  const error = localizedMessage(err, run.t);
  run.deps.emit({ type: "error", message: error });
  return { cancelled: false, error };
}

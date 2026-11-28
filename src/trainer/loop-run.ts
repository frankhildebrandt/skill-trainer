import type { Translate, TranslationKey, TranslationValues } from "../shared/i18n";
import { defaultTranslate } from "../shared/i18n";
import { aggregate } from "../shared/score";
import type { AggregateScore, Rejection, StepRecord, TrainingResult, Trajectory } from "../shared/types";
import type { Variant } from "./batch";
import { pairedGate, type GateOutcome } from "./gate";
import type { Proposal } from "./json";
import type { TrainerDeps, TrainLoopConfig } from "./loop";
import { withDocument } from "./skill-bundle";
import { buildTasks, type TaskSpec } from "./tasks";

/** The mutable state of one training loop, shared by its phases. */
export interface LoopRun {
  readonly config: TrainLoopConfig;
  readonly deps: TrainerDeps;
  readonly t: Translate;
  readonly tasks: { train: TaskSpec[]; selection: TaskSpec[] };
  readonly original: Variant;
  /** The incumbent skill; only an accepted gate replaces it. */
  current: Variant;
  /** The incumbent's most recent selection score. */
  currentScore: AggregateScore;
  baseline: AggregateScore;
  best: AggregateScore;
  /** Training runs of the last step, which feed the slow update. */
  lastTrain: Trajectory[];
  readonly steps: StepRecord[];
  readonly rejected: Rejection[];
}

/** Sets up a loop over the configured skill with the training and selection tasks. */
export function startLoopRun(config: TrainLoopConfig, deps: TrainerDeps): LoopRun {
  const original: Variant = { skill: config.skill, files: withDocument(config.files ?? [], config.skill) };
  const empty = aggregate([]);
  return {
    config,
    deps,
    t: deps.translate ?? defaultTranslate,
    tasks: buildTasks(config.task, config.extraTasks, config.trainBatch, config.selectionRepeats),
    original,
    current: original,
    currentScore: empty,
    baseline: empty,
    best: empty,
    lastTrain: [],
    steps: [],
    rejected: [],
  };
}

/** Keeps a step record and reports it. */
export function recordStep(run: LoopRun, step: StepRecord): void {
  run.steps.push(step);
  run.deps.emit({ type: "step", step });
}

/** Emits a log line, worded for an empty-repository gate when the session uses one. */
export function logForGround(run: LoopRun, emptyKey: TranslationKey, projectKey: TranslationKey, values: TranslationValues): void {
  run.deps.emit({ type: "log", message: run.t(run.config.gateOnEmptyRepo ? emptyKey : projectKey, values) });
}

/**
 * Gates a candidate against the incumbent. An accepted candidate becomes current and best; a
 * rejected one is remembered with its gate runs so the optimizer can learn from it.
 */
export async function gateCandidate(
  run: LoopRun,
  phase: Trajectory["phase"],
  candidate: Variant,
  attempt: Pick<Rejection, "edits" | "fileEdits" | "reasoning">,
): Promise<GateOutcome> {
  const outcome = await pairedGate(run.config, run.deps, run.tasks.selection, phase, run.current, candidate);
  if (outcome.accepted) {
    run.current = candidate;
    run.best = outcome.after;
  } else {
    run.rejected.push({ ...attempt, before: outcome.before, after: outcome.after, gateRuns: outcome.candidateRuns });
  }
  run.currentScore = outcome.accepted ? outcome.after : outcome.before;
  return outcome;
}

/** Asks the optimizer to improve the current skill from the given training runs. */
export function proposeFrom(run: LoopRun, kind: "step" | "slow", learningRate: number, train: Trajectory[]): Promise<Proposal> {
  const { config } = run;
  return run.deps.propose({
    skill: run.current.skill,
    kind,
    learningRate,
    budget: config.budget,
    train,
    rejected: run.rejected,
    files: run.current.files,
    emptyGate: config.gateOnEmptyRepo,
    skillScope: config.skillScope ?? "general",
    skillBrief: config.skillBrief,
    task: config.task,
    signal: config.signal,
  });
}

/** The loop's result, reported with a `done` event. */
export function finishLoop(run: LoopRun, end: { cancelled: boolean; error?: string }): TrainingResult {
  const summary: TrainingResult = {
    originalSkill: run.original.skill,
    bestSkill: run.current.skill,
    originalFiles: run.original.files,
    bestFiles: run.current.files,
    baseline: run.baseline,
    best: run.best,
    steps: run.steps,
    rejected: run.rejected,
    cancelled: end.cancelled,
    error: end.error,
    sessionDir: run.config.sessionDir,
  };
  run.deps.emit({ type: "done", summary });
  return summary;
}

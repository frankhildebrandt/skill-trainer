import type { TrainingResult } from "../shared/types";
import type { NormalizedTrain } from "../trainer/config";
import { trainSkill, type TrainerDeps } from "../trainer/loop";
import type { SkillBundle } from "../trainer/skill-bundle";
import { sessionAttempts } from "./attempt-runner";
import { prepareGrading } from "./check-author";
import { t } from "./locale";
import { assertFailingStart } from "./preflight";
import { withoutLoopDone, type Emit } from "./session-events";

/** Grades, preflights and trains a prepared skill bundle (the original skill or a fresh draft). */
export async function fineTune(
  config: NormalizedTrain,
  bundle: SkillBundle,
  sessionDir: string,
  controller: AbortController,
  emit: Emit,
  propose: TrainerDeps["propose"],
): Promise<TrainingResult> {
  const grading = await prepareGrading(config, sessionDir, controller, emit);
  emit({ type: "phase", phase: "preflight" });
  emit({ type: "log", message: t(config.gateOnEmptyRepo ? "backend.preflightEmpty" : "backend.preflight") });
  await assertFailingStart(config, grading, sessionDir, controller, emit);
  return trainSkill(
    {
      skill: bundle.document,
      task: config.task,
      extraTasks: config.extraTasks,
      targetModel: config.target.model,
      steps: config.steps,
      trainBatch: config.trainBatch,
      selectionRepeats: config.selectionRepeats,
      concurrency: config.concurrency,
      learningRate: config.learningRate,
      budget: config.budget,
      slowUpdate: config.slowUpdate,
      gateOnEmptyRepo: config.gateOnEmptyRepo,
      skillScope: config.skillScope,
      skillBrief: config.skillBrief,
      files: bundle.files,
      skillRoot: bundle.root,
      signal: controller.signal,
      sessionDir,
    },
    {
      emit: withoutLoopDone(emit),
      propose,
      translate: t,
      runAttempt: sessionAttempts(config, grading, sessionDir, emit),
    },
  );
}

import type { SkillFile, Trajectory } from "../shared/types";
import { throwIfAborted } from "./abort";
import type { TrainerDeps, TrainLoopConfig } from "./loop";
import { mapPool } from "./pool";
import { withDocument } from "./skill-bundle";
import type { TaskSpec } from "./tasks";

/** One skill folder state that runs can be measured with. */
export interface Variant {
  skill: string;
  files: SkillFile[];
}

export interface Job {
  task: TaskSpec;
  variant: Variant;
}

/**
 * Runs every job as its own attempt within the configured concurrency. The first
 * failure aborts the siblings, and the batch settles before the error is rethrown.
 * Throws an AbortError instead of returning when the session was cancelled meanwhile.
 */
export async function runBatch(
  config: TrainLoopConfig,
  deps: TrainerDeps,
  jobs: Job[],
  phase: Trajectory["phase"],
): Promise<Trajectory[]> {
  throwIfAborted(config.signal);
  const controller = new AbortController();
  const onParent = () => controller.abort(config.signal.reason);
  config.signal.addEventListener("abort", onParent, { once: true });
  try {
    const runs = await mapPool(jobs, config.concurrency, (job) =>
      deps.runAttempt({
        phase,
        ground: phase === "train" || !config.gateOnEmptyRepo ? "repo" : "empty",
        skill: job.variant.skill,
        files: withDocument(job.variant.files, job.variant.skill),
        skillRoot: config.skillRoot ?? "",
        taskPrompt: job.task.prompt,
        model: config.targetModel,
        signal: controller.signal,
      }).catch((err: unknown) => {
        controller.abort();
        throw err;
      }),
    controller.signal);
    throwIfAborted(config.signal);
    return runs;
  } finally {
    config.signal.removeEventListener("abort", onParent);
  }
}

/** Pairs every task with one variant. */
export function jobsFor(tasks: TaskSpec[], variant: Variant): Job[] {
  return tasks.map((task) => ({ task, variant }));
}

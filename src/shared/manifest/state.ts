import { z } from "zod";

/** Format version of `.skill-trainer/state.json`. */
export const STATE_VERSION = 1;

const digest = z.string().regex(/^sha256:[0-9a-f]{64}$/);

const scoreSchema = z.object({
  /** Runs whose check exited 0. */
  passes: z.int().nonnegative(),
  runs: z.int().nonnegative(),
  /** Mean tool calls of the passing runs. */
  toolCalls: z.number().nonnegative(),
});

export const recordSchema = z.object({
  /** ISO timestamp of the measurement. */
  trainedAt: z.string(),
  /** Digest of the skill folder this record describes. */
  skillDigest: digest,
  /** Digest of task, extra tasks and verification the skill was measured with. */
  scenarioDigest: digest,
  target: z.object({ provider: z.string(), model: z.string() }),
  baseline: scoreSchema,
  best: scoreSchema,
  /** Whether training changed the skill; false when no candidate beat it. */
  improved: z.boolean(),
});

/** Training state of a project: per skill folder, per scenario ID, the last measured result. */
export const stateSchema = z.object({
  version: z.literal(STATE_VERSION),
  skills: z.record(z.string(), z.record(z.string(), recordSchema)),
});

export type ScenarioRecord = z.infer<typeof recordSchema>;
export type RecordedScore = z.infer<typeof scoreSchema>;
export type ProjectState = z.infer<typeof stateSchema>;

/** The state of a project that was never trained. */
export function emptyState(): ProjectState {
  return { version: STATE_VERSION, skills: {} };
}

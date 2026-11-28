import { z } from "zod";
import { STATE_VERSION, type ProjectState } from "./state";

const digest = z.string().regex(/^sha256:[0-9a-f]{64}$/);

const scoreSchema = z.object({
  passes: z.int().nonnegative(),
  runs: z.int().nonnegative(),
  toolCalls: z.number().nonnegative(),
});

const recordSchema = z.object({
  trainedAt: z.string(),
  skillDigest: digest,
  scenarioDigest: digest,
  target: z.object({ provider: z.string(), model: z.string() }),
  baseline: scoreSchema,
  best: scoreSchema,
  improved: z.boolean(),
});

/** Validates `.skill-trainer/state.json`; unknown fields of newer versions are dropped. */
export const stateSchema = z.object({
  version: z.literal(STATE_VERSION),
  skills: z.record(z.string(), z.record(z.string(), recordSchema)),
}) satisfies z.ZodType<ProjectState>;

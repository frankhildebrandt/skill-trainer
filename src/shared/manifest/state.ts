/** Format version of `.skill-trainer/state.json`. */
export const STATE_VERSION = 1;

/** Passing runs, total runs and mean tool calls of the passing runs. */
export interface RecordedScore {
  /** Runs whose check exited 0. */
  passes: number;
  runs: number;
  toolCalls: number;
}

/** The last measured result of one scenario. */
export interface ScenarioRecord {
  /** ISO timestamp of the measurement. */
  trainedAt: string;
  /** Digest of the skill folder this record describes. */
  skillDigest: string;
  /** Digest of task, extra tasks and verification the skill was measured with. */
  scenarioDigest: string;
  target: { provider: string; model: string };
  baseline: RecordedScore;
  best: RecordedScore;
  /** Whether training changed the skill; false when no candidate beat it. */
  improved: boolean;
}

/** Training state of a project: per skill folder, per scenario ID, the last measured result. */
export interface ProjectState {
  version: 1;
  skills: Record<string, Record<string, ScenarioRecord>>;
}

/** The state of a project that was never trained. */
export function emptyState(): ProjectState {
  return { version: STATE_VERSION, skills: {} };
}

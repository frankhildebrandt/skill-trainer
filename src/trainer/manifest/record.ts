import fs from "node:fs/promises";
import path from "node:path";
import { toRepoPath } from "../../shared/manifest/paths";
import { resolveScenario } from "../../shared/manifest/resolve";
import type { RecordedScore, ScenarioRecord } from "../../shared/manifest/state";
import type { AggregateScore, SessionSummary } from "../../shared/types";
import type { NormalizedTrain } from "../config";
import { loadSkillBundle } from "../skill-bundle";
import { scenarioDigest, skillDigest } from "./digest";
import { loadManifest } from "./load";
import { recordScenario } from "./state-file";

/** A finished session and the skill folder that now holds the skill it measured as best. */
export interface TrainingOutcome {
  config: NormalizedTrain;
  summary: SessionSummary;
  skillRoot: string;
  /** Whether the skill folder differs from the one the session started with. */
  improved: boolean;
  now: Date;
}

/**
 * Records a session in the project's training state and returns the state file's path. Only
 * a completed fine-tuning of a scenario the manifest defines for this skill is recorded;
 * anything else returns null and leaves the project untouched.
 */
export async function recordTraining(outcome: TrainingOutcome): Promise<string | null> {
  const { config, summary } = outcome;
  if (!config.scenarioId || !summary.fineTuned || summary.cancelled || summary.error) return null;
  const root = await fs.realpath(config.workspacePath);
  const key = toRepoPath(path.relative(root, await fs.realpath(outcome.skillRoot)));
  const manifest = await loadManifest(root);
  if (!manifest || !resolveScenario(manifest, key, config.scenarioId)) return null;
  const bundle = await loadSkillBundle(outcome.skillRoot);
  const record: ScenarioRecord = {
    trainedAt: outcome.now.toISOString(),
    skillDigest: skillDigest(bundle.files),
    scenarioDigest: scenarioDigest(config),
    target: { provider: config.target.connection.kind, model: config.target.model },
    baseline: recorded(summary.baseline),
    best: recorded(summary.best),
    improved: outcome.improved,
  };
  return recordScenario(root, key, config.scenarioId, record);
}

function recorded(score: AggregateScore): RecordedScore {
  return { passes: score.passes, runs: score.runs, toolCalls: Math.round(score.toolCalls * 10) / 10 };
}

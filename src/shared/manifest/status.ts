import type { ScenarioRecord } from "./state";

/** `untrained`: never measured. `current`: the record still describes the project. `stale`: something changed since. */
export type ScenarioStatus = "untrained" | "current" | "stale";

/** What changed since the record: the skill's files, the scenario's task or check, or the pinned target. */
export type StaleReason = "skill" | "scenario" | "target";

/** What a scenario looks like now, to be compared with its record. */
export interface ScenarioSnapshot {
  skillDigest: string;
  scenarioDigest: string;
  /** Provider kind and model the manifest pins; a field it leaves open is never stale. */
  target: { provider?: string; model?: string };
}

/** Whether a scenario's record is still valid, and if not, why. */
export function scenarioStatus(now: ScenarioSnapshot, record: ScenarioRecord | undefined): { status: ScenarioStatus; reasons: StaleReason[] } {
  if (!record) return { status: "untrained", reasons: [] };
  const reasons: StaleReason[] = [];
  if (record.skillDigest !== now.skillDigest) reasons.push("skill");
  if (record.scenarioDigest !== now.scenarioDigest) reasons.push("scenario");
  const { provider, model } = now.target;
  if ((provider !== undefined && provider !== record.target.provider) || (model !== undefined && model !== record.target.model)) {
    reasons.push("target");
  }
  return { status: reasons.length > 0 ? "stale" : "current", reasons };
}

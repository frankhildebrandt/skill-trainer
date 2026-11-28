import { describe, expect, it } from "vitest";
import type { ScenarioRecord } from "./state";
import { scenarioStatus } from "./status";

const A = `sha256:${"a".repeat(64)}`;
const B = `sha256:${"b".repeat(64)}`;
const score = { passes: 3, runs: 3, toolCalls: 20 };
const record: ScenarioRecord = {
  trainedAt: "2026-11-28T14:00:00.000Z", skillDigest: A, scenarioDigest: A,
  target: { provider: "anthropic", model: "claude-opus-5-5" }, baseline: score, best: score, improved: true,
};

describe("scenarioStatus", () => {
  it("is untrained without a record", () => {
    expect(scenarioStatus({ skillDigest: A, scenarioDigest: A, target: {} }, undefined)).toEqual({ status: "untrained", reasons: [] });
  });

  it("is current when skill, scenario and pinned target match the record", () => {
    const now = { skillDigest: A, scenarioDigest: A, target: { provider: "anthropic", model: "claude-opus-5-5" } };
    expect(scenarioStatus(now, record)).toEqual({ status: "current", reasons: [] });
  });

  it("ignores target fields the manifest leaves open", () => {
    expect(scenarioStatus({ skillDigest: A, scenarioDigest: A, target: {} }, record).status).toBe("current");
    expect(scenarioStatus({ skillDigest: A, scenarioDigest: A, target: { provider: "anthropic" } }, record).status).toBe("current");
  });

  it("names every reason a record went stale", () => {
    const now = { skillDigest: B, scenarioDigest: B, target: { model: "claude-sonnet-5-5" } };
    expect(scenarioStatus(now, record)).toEqual({ status: "stale", reasons: ["skill", "scenario", "target"] });
    expect(scenarioStatus({ skillDigest: A, scenarioDigest: A, target: { provider: "cursor" } }, record).reasons).toEqual(["target"]);
  });
});

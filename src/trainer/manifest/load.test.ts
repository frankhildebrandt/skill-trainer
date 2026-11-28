import { describe, expect, it } from "vitest";
import { LocalizedError } from "../../shared/localized-error";
import { parseManifest } from "./load";

const FULL = `
version: 1
sources:
  - path: skills
    mcp:
      uriPrefix: skill://acme
defaults:
  scope: general
  target: { provider: anthropic, model: claude-opus-5-5 }
  optimizer: { model: claude-opus-5-5 }
  training: { steps: 2, batch: 2, gateRepeats: 3, concurrency: 2, runBudget: null }
skills:
  skills/billing/refunds:
    uri: skill://acme/billing/refunds/SKILL.md
    target: { provider: { kind: compatible, baseUrl: "https://llm.example/v1", apiKeyEnv: LLM_KEY } }
    scenarios:
      - id: partial-refund
        task: |
          Implement partial refunds.
          Keep the ledger balanced.
        extraTasks:
          - Refund in a foreign currency
        verify: { command: npm test -- refunds }
      - id: standalone
        task: Build it from scratch.
        verify: { mode: agent }
        gateOnEmptyRepo: true
`;

function reason(text: string): string {
  try {
    parseManifest(text);
  } catch (error) {
    if (error instanceof LocalizedError) return String(error.values.reason);
    throw error;
  }
  throw new Error("manifest was accepted");
}

describe("parseManifest", () => {
  it("reads a complete manifest", () => {
    const manifest = parseManifest(FULL);
    expect(manifest.sources).toEqual([{ path: "skills", mcp: { uriPrefix: "skill://acme" } }]);
    expect(manifest.defaults?.training?.runBudget).toBeNull();
    const skill = manifest.skills?.["skills/billing/refunds"];
    expect(skill?.scenarios?.[0]).toEqual({
      id: "partial-refund",
      task: "Implement partial refunds.\nKeep the ledger balanced.",
      extraTasks: ["Refund in a foreign currency"],
      verify: { command: "npm test -- refunds" },
    });
    expect(skill?.scenarios?.[1]?.verify).toEqual({ mode: "agent" });
  });

  it("accepts the smallest manifest", () => {
    expect(parseManifest("version: 1\n")).toEqual({ version: 1 });
  });

  it("reports YAML syntax errors", () => {
    expect(reason("version: 1\nskills: [")).toMatch(/line 2/);
  });

  it("names the place of a schema violation", () => {
    expect(reason("version: 2")).toMatch(/^version:/);
    expect(reason("version: 1\ndefaults: { target: { modle: x } }")).toMatch(/defaults\.target/);
    expect(reason("version: 1\nsources: [{ path: ../outside }]")).toMatch(/sources\.0\.path/);
    expect(reason("version: 1\nsources: [{ path: skills, mcp: { uriPrefix: 'skill://acme/' } }]")).toMatch(/uriPrefix/);
    expect(reason("version: 1\nskills: { /abs: {} }")).toMatch(/skills/);
    expect(reason("version: 1\ndefaults: { training: { steps: 0 } }")).toMatch(/training\.steps/);
  });

  it("refuses scenarios without a check, with both check forms, or with a repeated ID", () => {
    const scenario = (body: string) => `version: 1\nskills:\n  skills/a:\n    scenarios:\n${body}`;
    expect(reason(scenario("      - { id: one, task: t }"))).toMatch(/verify/);
    expect(reason(scenario("      - { id: one, task: t, verify: { command: x, mode: agent } }"))).toMatch(/verify/);
    expect(reason(scenario("      - { id: One, task: t, verify: { command: x } }"))).toMatch(/scenarios\.0\.id/);
    expect(reason(scenario("      - { id: one, task: t, verify: { command: x } }\n      - { id: one, task: u, verify: { command: y } }"))).toMatch(/duplicate scenario id "one"/);
  });
});

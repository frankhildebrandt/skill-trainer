import { describe, expect, it } from "vitest";
import type { SessionSummary } from "@shared/types";
import { bundleChanged, measuredImprovement, reportBody, resultTitle } from "./report";

function summary(patch: Partial<SessionSummary> = {}): SessionSummary {
  const score = { gate: 0, hard: 0, soft: 0, runs: 0, passes: 0, toolCalls: 0 };
  return {
    workflow: "create",
    originalSkill: "",
    bestSkill: "# New skill",
    originalFiles: [],
    bestFiles: [],
    baseline: score,
    best: score,
    steps: [],
    rejected: [],
    cancelled: false,
    sessionDir: "session",
    draft: { kind: "create", reasoning: "Added a helper.", skill: "# New skill", files: [] },
    fineTuned: false,
    ...patch,
  };
}

describe("workflow report", () => {
  it("names provider and model of both roles below the verdict", () => {
    const roles = { target: { provider: "OpenRouter", model: "qwen/qwen3-32b" }, optimizer: { provider: "Anthropic Claude", model: "claude-opus-5-5" } };
    const lines = reportBody(summary({ roles }), "de").split("\n");
    expect(lines.slice(1, 3)).toEqual(["", "Zielmodell `qwen/qwen3-32b` über OpenRouter · Optimierer `claude-opus-5-5` über Anthropic Claude"]);
    expect(reportBody(summary({ roles }), "en")).toContain("Target model `qwen/qwen3-32b` via OpenRouter");
  });

  it("names only the roles a session recorded", () => {
    const optimizer = { provider: "Cursor", model: "composer-2.5" };
    expect(reportBody(summary({ roles: { optimizer } }), "de").split("\n")[2]).toBe("Optimierer `composer-2.5` über Cursor");
    expect(reportBody(summary(), "de")).not.toContain("Optimierer");
  });

  it("lets users save a draft without claiming a measured improvement", () => {
    const draft = summary();
    expect(bundleChanged(draft)).toBe(true);
    expect(measuredImprovement(draft)).toBe(false);
    expect(resultTitle(draft, "de")).toContain("ungemessen");
    expect(reportBody(draft, "de")).toContain("keine Leistungsmessung");
    expect(reportBody(draft, "de")).not.toContain("0/0");
  });

  it("keeps a prepared draft saveable when fine-tuning fails before a baseline", () => {
    const draft = summary({ error: "Prüfbefehl bereits grün" });
    expect(bundleChanged(draft)).toBe(true);
    expect(resultTitle(draft, "de")).toContain("Entwurf vorbereitet");
    expect(reportBody(draft, "de")).toContain(draft.error);
  });

  it("distinguishes a tested draft from a gated improvement", () => {
    const baseline = { gate: 0.9, hard: 1, soft: 0.33, runs: 2, passes: 2, toolCalls: 16 };
    const draft = summary({ baseline, best: baseline, fineTuned: true });
    expect(resultTitle(draft, "de")).toBe("Entwurf trainiert");
    expect(reportBody(draft, "de")).toContain("keine zusätzliche Verbesserung");
    expect(resultTitle({ ...draft, best: { ...baseline, gate: 0.95, toolCalls: 4 } }, "de")).toBe("Bessere Fassung gemessen");
  });

  it("claims an improvement only when the lexicographic comparison says so", () => {
    const baseline = { gate: 0.9, hard: 1, soft: 0.33, runs: 2, passes: 2, toolCalls: 16 };
    expect(measuredImprovement(summary({ baseline, best: { ...baseline, gate: 0.91, toolCalls: 15.5 } }))).toBe(false);
    expect(measuredImprovement(summary({ baseline: { ...baseline, passes: 1, gate: 0.95, toolCalls: 1 }, best: baseline }))).toBe(true);
  });

  it("detects companion-file changes even when SKILL.md stays unchanged", () => {
    expect(bundleChanged(summary({
      originalSkill: "# Skill",
      bestSkill: "# Skill",
      originalFiles: [{ path: "references/old.md", text: "old" }],
      bestFiles: [{ path: "scripts/new.sh", text: "new" }],
    }))).toBe(true);
  });

  it("detects when a script was made executable", () => {
    expect(bundleChanged(summary({
      originalSkill: "# Skill",
      bestSkill: "# Skill",
      originalFiles: [{ path: "scripts/run.sh", text: "echo hi" }],
      bestFiles: [{ path: "scripts/run.sh", text: "echo hi", executable: true }],
    }))).toBe(true);
  });
});

describe("localized workflow report", () => {
  it("translates the unmeasured draft report in every supported language", () => {
    const expected = {
      de: "Entwurf vorbereitet · ungemessen",
      en: "Draft prepared · unmeasured",
      fr: "Brouillon préparé · non évalué",
      it: "Bozza preparata · non valutata",
      es: "Borrador preparado · sin evaluar",
      nl: "Concept voorbereid · niet gemeten",
    } as const;
    for (const locale of Object.keys(expected) as Array<keyof typeof expected>) {
      const draft = summary();
      expect(resultTitle(draft, locale)).toBe(expected[locale]);
      expect(reportBody(draft, locale)).toContain(expected[locale]);
      expect(reportBody(draft, locale)).toContain("Added a helper.");
      expect(reportBody(draft, locale)).not.toContain("0/0");
    }
  });

  it("formats measured scores for the selected locale while retaining generated content", () => {
    const draft = summary({
      baseline: { gate: 0.85, hard: 1, soft: 0, runs: 2, passes: 2, toolCalls: 0 },
      best: { gate: 0.955, hard: 1, soft: 0.7, runs: 2, passes: 2, toolCalls: 3 },
      error: "User-supplied diagnostic",
    });
    const english = reportBody(draft, "en");
    const french = reportBody(draft, "fr");
    expect(english).toContain("**95.5**");
    expect(english).toContain("2/2 passed");
    expect(french).toContain("**95,5**");
    expect(french).toContain("2/2 réussies");
    expect(english).toContain("User-supplied diagnostic");
    expect(french).toContain("User-supplied diagnostic");
  });
});

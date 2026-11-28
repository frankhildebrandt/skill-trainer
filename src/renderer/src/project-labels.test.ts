import { describe, expect, it } from "vitest";
import { translate, type Translate } from "@shared/i18n";
import type { ScenarioRecord } from "@shared/manifest/state";
import { recordLabel, statusLabel, statusTone, warningLabel } from "./project-labels";

const t: Translate = (key, values) => translate("en", key, values);

describe("project labels", () => {
  it("names a status with its reasons", () => {
    expect(statusLabel({ status: "untrained", reasons: [] }, t)).toBe("untrained");
    expect(statusLabel({ status: "stale", reasons: ["skill", "target"] }, t)).toBe("stale · skill changed · target changed");
    expect([statusTone("current"), statusTone("stale"), statusTone("untrained")]).toEqual(["good", "bad", ""]);
  });

  it("summarizes the last training", () => {
    const record = { trainedAt: "2026-11-28T14:00:00.000Z", target: { provider: "anthropic", model: "claude-opus-5-5" },
      baseline: { passes: 1, runs: 3, toolCalls: 30 }, best: { passes: 3, runs: 3, toolCalls: 20 } } as ScenarioRecord;
    expect(recordLabel(record, "en", t)).toBe("Last Nov 28, 2026 with claude-opus-5-5 · 3/3 passing, before 1/3");
  });

  it("distinguishes a missing from a differing frontmatter name", () => {
    expect(warningLabel({ kind: "nameMismatch", expected: "review", actual: null }, t)).toBe("The frontmatter lacks name: review.");
    expect(warningLabel({ kind: "nameMismatch", expected: "review", actual: "code-review" }, t)).toContain("name: code-review");
  });
});

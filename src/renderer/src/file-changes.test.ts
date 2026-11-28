import { describe, expect, it } from "vitest";
import { translate } from "@shared/i18n";
import type { SessionSummary, SkillFile } from "@shared/types";
import { fileChanges } from "./file-changes";

const t = (key: Parameters<typeof translate>[1], values?: Parameters<typeof translate>[2]) => translate("en", key, values);

function summary(originalFiles: SkillFile[], bestFiles: SkillFile[]): SessionSummary {
  const score = { gate: 0, hard: 0, soft: 0, runs: 0, passes: 0, toolCalls: 0 };
  return { workflow: "train", fineTuned: false, originalSkill: "", bestSkill: "", originalFiles, bestFiles,
    baseline: score, best: score, steps: [], rejected: [], cancelled: false, sessionDir: "" };
}

describe("file changes", () => {
  it("diffs changed helper files in path order and skips SKILL.md and unchanged files", () => {
    const changes = fileChanges(summary(
      [{ path: "SKILL.md", text: "a" }, { path: "z.md", text: "same" }, { path: "b.md", text: "old\n" }],
      [{ path: "SKILL.md", text: "b" }, { path: "z.md", text: "same" }, { path: "b.md", text: "new\n" }, { path: "a.sh", text: "run\n", executable: true }],
    ), t);
    expect(changes.map((change) => change.path)).toEqual(["a.sh", "b.md"]);
    expect(changes[0]?.diff).toContain(translate("en", "app.executableMode", { value: translate("en", "app.yes") }));
  });

  it("describes binary changes instead of diffing them", () => {
    const changes = fileChanges(summary([{ path: "logo.png", base64: "AA==" }], [{ path: "logo.png", base64: "AQ==" }]), t);
    expect(changes).toEqual([{ path: "logo.png", diff: translate("en", "app.binaryChanged") }]);
  });
});

import fs from "node:fs/promises";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { LocalizedError } from "../../shared/localized-error";
import type { ScenarioRecord } from "../../shared/manifest/state";
import { digestOf, scenarioDigest, skillDigest } from "./digest";
import { tempProject } from "./fixture";
import { readState, recordScenario, statePath } from "./state-file";

let root: string;
let cleanup: () => Promise<void>;

beforeEach(async () => {
  ({ root, cleanup } = await tempProject());
});

afterEach(() => cleanup());

function record(model: string): ScenarioRecord {
  const score = { passes: 2, runs: 3, toolCalls: 12.5 };
  return { trainedAt: "2026-11-28T14:00:00.000Z", skillDigest: digestOf("skill"), scenarioDigest: digestOf("scenario"),
    target: { provider: "anthropic", model }, baseline: score, best: score, improved: false };
}

describe("training state", () => {
  it("is empty for a project that was never trained", async () => {
    expect(await readState(root)).toEqual({ version: 1, skills: {} });
  });

  it("keeps other records and writes keys in order", async () => {
    await recordScenario(root, "skills/b", "two", record("m1"));
    await recordScenario(root, "skills/a", "one", record("m2"));
    const file = await recordScenario(root, "skills/b", "one", record("m3"));
    expect(file).toBe(statePath(root));
    const text = await fs.readFile(file, "utf8");
    expect(text.endsWith("}\n")).toBe(true);
    expect(text.indexOf('"skills/a"')).toBeLessThan(text.indexOf('"skills/b"'));
    const state = await readState(root);
    expect(Object.keys(state.skills["skills/b"] ?? {})).toEqual(["one", "two"]);
    expect(state.skills["skills/a"]?.one?.target.model).toBe("m2");
    expect(await fs.readdir(path.dirname(file))).toEqual(["state.json"]);
  });

  it("refuses an invalid state file instead of overwriting it", async () => {
    await fs.mkdir(path.dirname(statePath(root)), { recursive: true });
    await fs.writeFile(statePath(root), "{ not json");
    await expect(readState(root)).rejects.toBeInstanceOf(LocalizedError);
    await expect(recordScenario(root, "skills/a", "one", record("m"))).rejects.toBeInstanceOf(LocalizedError);
    expect(await fs.readFile(statePath(root), "utf8")).toBe("{ not json");
  });

  it("does not write through a symbolic link", async () => {
    const outside = await tempProject();
    try {
      await fs.symlink(outside.root, path.join(root, ".skill-trainer"));
      await expect(recordScenario(root, "skills/a", "one", record("m"))).rejects.toMatchObject({ key: "project.fileIsLink" });
      expect(await fs.readdir(outside.root)).toEqual([]);
    } finally {
      await outside.cleanup();
    }
  });
});

describe("digests", () => {
  it("uses the sha256 form of SEP-2640", () => {
    expect(digestOf("")).toBe("sha256:e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });

  it("changes with content, path and file set, but not with file order", () => {
    const files = [{ path: "SKILL.md", text: "a" }, { path: "scripts/run.sh", text: "b" }];
    const digest = skillDigest(files);
    expect(skillDigest([...files].reverse())).toBe(digest);
    expect(skillDigest([{ path: "SKILL.md", text: "a!" }, files[1]!])).not.toBe(digest);
    expect(skillDigest([files[0]!, { path: "scripts/go.sh", text: "b" }])).not.toBe(digest);
    expect(skillDigest([files[0]!])).not.toBe(digest);
    expect(skillDigest([{ path: "SKILL.md", base64: Buffer.from("a").toString("base64") }, files[1]!])).toBe(digest);
  });

  it("covers task, extra tasks and verification of a scenario", () => {
    const fields = { task: "t", extraTasks: ["a"], verifyMode: "command" as const, verifyCommand: "npm test", gateOnEmptyRepo: false };
    const digest = scenarioDigest(fields);
    expect(scenarioDigest({ ...fields })).toBe(digest);
    for (const change of [{ task: "u" }, { extraTasks: [] }, { verifyCommand: "make" }, { gateOnEmptyRepo: true }, { verifyMode: "agent" as const }]) {
      expect(scenarioDigest({ ...fields, ...change }), JSON.stringify(change)).not.toBe(digest);
    }
    expect(scenarioDigest({ ...fields, verifyMode: "agent", verifyCommand: "x" })).toBe(scenarioDigest({ ...fields, verifyMode: "agent", verifyCommand: "y" }));
  });
});

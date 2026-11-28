import fs from "node:fs/promises";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { tempProject, writeManifestText } from "./fixture";
import { loadManifest, manifestPath } from "./load";
import { initManifest, saveScenario, SCHEMA_URL } from "./write";

let root: string;
let cleanup: () => Promise<void>;

beforeEach(async () => {
  ({ root, cleanup } = await tempProject());
});

afterEach(() => cleanup());

const scenario = { id: "partial", task: "Implement partial refunds.\nKeep the ledger balanced.", verify: { command: "npm test -- refunds" } };

describe("initManifest", () => {
  it("creates a valid manifest that points editors at the schema", async () => {
    await initManifest(root, { sources: [{ path: "skills" }], defaults: { target: { provider: "anthropic", model: "claude-opus-5-5" } } });
    const text = await fs.readFile(manifestPath(root), "utf8");
    expect(text.startsWith(`# yaml-language-server: $schema=${SCHEMA_URL}\n`)).toBe(true);
    expect(await loadManifest(root)).toEqual({
      version: 1, sources: [{ path: "skills" }], defaults: { target: { provider: "anthropic", model: "claude-opus-5-5" } },
    });
  });

  it("leaves out empty sources and refuses to replace a manifest", async () => {
    await initManifest(root, { sources: [], defaults: {} });
    expect(await loadManifest(root)).toEqual({ version: 1, defaults: {} });
    await expect(initManifest(root, { sources: [], defaults: {} })).rejects.toMatchObject({ key: "project.manifestExists" });
  });
});

describe("saveScenario", () => {
  it("creates the manifest when the project has none", async () => {
    await saveScenario(root, "skills/refunds", scenario);
    expect(await loadManifest(root)).toEqual({ version: 1, skills: { "skills/refunds": { scenarios: [scenario] } } });
  });

  it("adds and replaces scenarios and keeps comments and other content", async () => {
    await writeManifestText(root, `# Maintained by the billing team.
version: 1
defaults:
  target: { model: claude-opus-5-5 } # pinned for the release
skills:
  skills/refunds:
    brief: Handle refunds.
    scenarios:
      - id: partial
        task: Old task.
        verify: { command: old }
      # Checks the module on its own.
      - id: standalone
        task: Build it.
        verify: { mode: agent }
`);
    await saveScenario(root, "skills/refunds", scenario);
    await saveScenario(root, "skills/refunds", { id: "currency", task: "Refund in EUR.", verify: { command: "npm test" }, extraTasks: ["USD"] });
    await saveScenario(root, "skills/review", { id: "one", task: "Review.", verify: { mode: "agent" } });

    const text = await fs.readFile(manifestPath(root), "utf8");
    expect(text).toContain("# Maintained by the billing team.");
    expect(text).toContain("# pinned for the release");
    expect(text).toContain("# Checks the module on its own.");
    const manifest = await loadManifest(root);
    expect(manifest?.skills?.["skills/refunds"]?.brief).toBe("Handle refunds.");
    expect(manifest?.skills?.["skills/refunds"]?.scenarios?.map((item) => item.id)).toEqual(["partial", "standalone", "currency"]);
    expect(manifest?.skills?.["skills/refunds"]?.scenarios?.[0]).toEqual(scenario);
    expect(manifest?.skills?.["skills/review"]?.scenarios).toEqual([{ id: "one", task: "Review.", verify: { mode: "agent" } }]);
  });

  it("does not touch an invalid manifest", async () => {
    await writeManifestText(root, "version: 7\n");
    await expect(saveScenario(root, "skills/refunds", scenario)).rejects.toMatchObject({ key: "project.manifestInvalid" });
    expect(await fs.readFile(manifestPath(root), "utf8")).toBe("version: 7\n");
  });
});

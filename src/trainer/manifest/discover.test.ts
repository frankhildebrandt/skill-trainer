import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { discoverSkills, listManifestSkills, manifestUri, skillKey } from "./discover";
import { tempProject, writeManifestText, writeSkill } from "./fixture";
import { parseManifest } from "./load";

let root: string;
let cleanup: () => Promise<void>;

beforeEach(async () => {
  ({ root, cleanup } = await tempProject());
  await writeSkill(root, "skills/billing/refunds", "refunds");
  await writeSkill(root, "skills/review", "review");
  await writeSkill(root, "examples/demo", "demo");
});

afterEach(() => cleanup());

describe("discoverSkills", () => {
  it("searches the whole project without a manifest", async () => {
    const skills = await discoverSkills(root, null);
    expect(skills.map(skillKey)).toEqual(["examples/demo", "skills/billing/refunds", "skills/review"]);
  });

  it("limits the search to the manifest's sources", async () => {
    const skills = await discoverSkills(root, parseManifest("version: 1\nsources: [{ path: skills }]"));
    expect(skills.map(skillKey)).toEqual(["skills/billing/refunds", "skills/review"]);
  });

  it("adds skills the manifest names outside its sources, once each", async () => {
    const manifest = parseManifest("version: 1\nsources: [{ path: skills }]\nskills: { examples/demo: {}, skills/review: {}, examples/none: {} }");
    const skills = await discoverSkills(root, manifest);
    expect(skills.map(skillKey)).toEqual(["examples/demo", "skills/billing/refunds", "skills/review"]);
  });

  it("ignores sources that do not exist", async () => {
    expect(await discoverSkills(root, parseManifest("version: 1\nsources: [{ path: nowhere }]"))).toEqual([]);
  });
});

describe("listManifestSkills", () => {
  it("follows the sources of the project's manifest", async () => {
    await writeManifestText(root, "version: 1\nsources: [{ path: examples }]\n");
    expect((await listManifestSkills(root)).map((skill) => skill.root)).toEqual([path.join(root, "examples", "demo")]);
  });

  it("falls back to the whole project when the manifest is invalid", async () => {
    await writeManifestText(root, "version: 99\n");
    expect(await listManifestSkills(root)).toHaveLength(3);
  });
});

describe("manifestUri", () => {
  const manifest = parseManifest(`
version: 1
sources:
  - path: skills
    mcp: { uriPrefix: skill://acme }
  - path: skills/billing
    mcp: { uriPrefix: skill://billing }
  - path: examples
skills:
  skills/review:
    uri: skill://reviews/review/SKILL.md
`);

  it("derives the URI from the innermost source with a prefix", () => {
    expect(manifestUri(manifest, "skills/billing/refunds")).toBe("skill://billing/refunds/SKILL.md");
    expect(manifestUri(manifest, "skills/other")).toBe("skill://acme/other/SKILL.md");
  });

  it("prefers the skill's own URI and yields none without a mapping", () => {
    expect(manifestUri(manifest, "skills/review")).toBe("skill://reviews/review/SKILL.md");
    expect(manifestUri(manifest, "examples/demo")).toBeNull();
    expect(manifestUri(null, "skills/review")).toBeNull();
  });
});

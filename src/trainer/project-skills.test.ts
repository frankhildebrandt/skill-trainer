import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { findSkills, projectRoot } from "./project-skills";

/** The skills of a whole project folder. */
async function listProjectSkills(workspace: string) {
  return findSkills(await projectRoot(workspace), []);
}

const roots: string[] = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true })));
});

describe("findSkills", () => {
  it("finds project skills and skips dependencies and symlink escapes", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "skill-trainer-skills-"));
    roots.push(root);
    const project = path.join(root, "project");
    await writeSkill(path.join(project, ".cursor", "skills", "alpha"), "alpha-skill", "Alpha procedure.");
    await writeSkill(path.join(project, "skills", "beta"), "beta-skill", "Beta procedure.");
    await writeSkill(path.join(project, "node_modules", "pkg"), "hidden", "Dependency.");
    await fs.mkdir(path.join(project, "docs"), { recursive: true });
    await fs.writeFile(path.join(project, "docs", "notes.md"), "not a skill");
    const outside = path.join(root, "outside");
    await writeSkill(outside, "outside", "Outside.");
    await fs.symlink(outside, path.join(project, "linked"));

    const skills = await listProjectSkills(project);
    expect(skills.map((skill) => skill.name)).toEqual(["alpha-skill", "beta-skill"]);
    expect(skills.map((skill) => skill.relative)).toEqual([".cursor/skills/alpha", path.join("skills", "beta")]);
  });

  it("searches only the given source folders and ignores those outside the project", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "skill-trainer-sources-"));
    roots.push(root);
    await fs.mkdir(path.join(root, "project"));
    const project = await fs.realpath(path.join(root, "project"));
    await writeSkill(path.join(project, "skills", "alpha"), "alpha", "Alpha.");
    await writeSkill(path.join(project, ".claude", "skills", "beta"), "beta", "Beta.");
    await writeSkill(path.join(project, "examples", "gamma"), "gamma", "Gamma.");
    await writeSkill(path.join(root, "outside", "delta"), "delta", "Delta.");
    await fs.symlink(path.join(root, "outside"), path.join(project, "linked"));

    const names = async (sources: string[]) => (await findSkills(project, sources)).map((skill) => skill.name);
    expect(await names(["skills", ".claude/skills"])).toEqual(["beta", "alpha"]);
    expect(await names(["skills", "skills/alpha"])).toEqual(["alpha"]);
    expect(await names(["linked", "missing"])).toEqual([]);
    expect(await names([])).toEqual(["gamma", "alpha"]);
  });

  it("includes a repository whose root is the skill", async () => {
    const root = await fs.mkdtemp(path.join(os.tmpdir(), "skill-trainer-root-skill-"));
    roots.push(root);
    await writeSkill(root, "root-skill", "The project is the skill.");
    const skills = await listProjectSkills(root);
    expect(skills).toEqual([{ root: await fs.realpath(root), relative: ".", name: "root-skill" }]);
  });
});

async function writeSkill(dir: string, name: string, description: string): Promise<void> {
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, "SKILL.md"), `---\nname: ${name}\ndescription: ${description}\n---\n\n# ${name}\n`);
}

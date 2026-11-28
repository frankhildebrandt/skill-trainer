import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { MANIFEST_FILE } from "../../shared/manifest/paths";

/** A temporary project folder for tests; `cleanup` removes it. */
export async function tempProject(): Promise<{ root: string; cleanup: () => Promise<void> }> {
  const root = await fs.realpath(await fs.mkdtemp(path.join(os.tmpdir(), "skill-trainer-project-")));
  return { root, cleanup: () => fs.rm(root, { recursive: true, force: true }) };
}

/** Writes a skill folder with a SKILL.md whose frontmatter carries `name`. */
export async function writeSkill(root: string, key: string, name: string, body = "Follow the procedure."): Promise<string> {
  const dir = path.join(root, key);
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(path.join(dir, "SKILL.md"), `---\nname: ${name}\ndescription: ${name} procedure.\n---\n\n${body}\n`);
  return dir;
}

/** Writes the project manifest. */
export async function writeManifestText(root: string, text: string): Promise<void> {
  const file = path.join(root, MANIFEST_FILE);
  await fs.mkdir(path.dirname(file), { recursive: true });
  await fs.writeFile(file, text);
}

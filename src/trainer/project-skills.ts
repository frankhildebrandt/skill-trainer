import { LocalizedError } from "../shared/localized-error";
import fs from "node:fs/promises";
import path from "node:path";
import type { ProjectSkill } from "../shared/types";
import { assertSafeWorkspace } from "./isolate";
import { frontmatterName } from "./skill-file";

export type { ProjectSkill };

const SKIP = new Set(["node_modules", ".venv", "venv", "target", ".next", "dist", "out", "build", "coverage", "__pycache__", ".git"]);
const DOT_DIRS = new Set([".cursor", ".agents", ".codex"]);
const MAX_DEPTH = 8;
const MAX_SKILLS = 100;

/** Skills are directories that contain a SKILL.md inside the project. */
export async function listProjectSkills(workspace: string): Promise<ProjectSkill[]> {
  return findSkills(await projectRoot(workspace), []);
}

/** The real path of a project folder; broad folders such as the home directory are refused. */
export async function projectRoot(workspace: string): Promise<string> {
  const root = await fs.realpath(path.resolve(workspace));
  assertSafeWorkspace(root);
  const stat = await fs.stat(root);
  if (!stat.isDirectory()) throw new LocalizedError("diagnostics.projectNotDirectory");
  return root;
}

/**
 * The skills below the given folders of a project, or below the project itself when `sources`
 * is empty, sorted by path. Source folders that are missing or resolve outside the project
 * yield nothing.
 */
export async function findSkills(root: string, sources: string[]): Promise<ProjectSkill[]> {
  const found = new Map<string, ProjectSkill>();
  const starts = sources.length > 0 ? await sourceFolders(root, sources) : [root];
  for (const start of starts) await walk(root, start, 0, found);
  return [...found.values()].sort((left, right) => left.relative.localeCompare(right.relative));
}

/** The existing source folders that really lie inside the project. */
async function sourceFolders(root: string, sources: string[]): Promise<string[]> {
  const folders: string[] = [];
  for (const source of sources) {
    const real = await fs.realpath(path.join(root, source)).catch(() => null);
    if (real && (real === root || real.startsWith(root + path.sep))) folders.push(real);
  }
  return folders;
}

async function walk(workspace: string, dir: string, depth: number, found: Map<string, ProjectSkill>): Promise<void> {
  if (found.size >= MAX_SKILLS) return;
  const skill = await skillAt(workspace, dir);
  if (skill) {
    if (!found.has(dir)) found.set(dir, skill);
    return;
  }
  if (depth >= MAX_DEPTH) return;
  const entries = await fs.readdir(dir, { withFileTypes: true }).catch(() => []);
  const dirs = entries
    .filter((entry) => entry.isDirectory() && !entry.isSymbolicLink())
    .sort((left, right) => left.name.localeCompare(right.name));
  for (const entry of dirs) {
    if (SKIP.has(entry.name)) continue;
    if (entry.name.startsWith(".") && !DOT_DIRS.has(entry.name)) continue;
    await walk(workspace, path.join(dir, entry.name), depth + 1, found);
    if (found.size >= MAX_SKILLS) return;
  }
}

/** The skill whose SKILL.md lies directly in `dir`, or null when the folder is not a skill. */
export async function skillAt(workspace: string, dir: string): Promise<ProjectSkill | null> {
  const skillFile = path.join(dir, "SKILL.md");
  if (!(await isFile(skillFile))) return null;
  const text = await fs.readFile(skillFile, "utf8");
  return { root: dir, relative: path.relative(workspace, dir) || ".", name: frontmatterName(text) ?? path.basename(dir) };
}

async function isFile(file: string): Promise<boolean> {
  const stat = await fs.stat(file).catch(() => null);
  return Boolean(stat?.isFile());
}

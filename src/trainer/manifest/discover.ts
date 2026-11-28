import fs from "node:fs/promises";
import path from "node:path";
import { toRepoPath } from "../../shared/manifest/paths";
import type { ProjectManifest } from "../../shared/manifest/schema";
import { skillUri } from "../../shared/manifest/skill-uri";
import type { ProjectSkill } from "../../shared/types";
import { findSkills, projectRoot, skillAt } from "../project-skills";
import { loadManifest } from "./load";

/**
 * The skills of a project for the skill select. A manifest with `sources` limits the search to
 * those folders; an unreadable manifest is ignored here and reported by the project view.
 */
export async function listManifestSkills(workspace: string): Promise<ProjectSkill[]> {
  const root = await projectRoot(workspace);
  return discoverSkills(root, await loadManifest(root).catch(() => null));
}

/**
 * The skills a manifest defines: every skill below its sources, or in the whole project
 * without sources, plus every folder its `skills` section names that has a SKILL.md.
 */
export async function discoverSkills(root: string, manifest: ProjectManifest | null): Promise<ProjectSkill[]> {
  const found = await findSkills(root, (manifest?.sources ?? []).map((source) => source.path));
  const known = new Set(found.map((skill) => skill.root));
  for (const key of Object.keys(manifest?.skills ?? {})) {
    const folder = await fs.realpath(path.join(root, key)).catch(() => null);
    if (!folder || known.has(folder) || !folder.startsWith(root + path.sep)) continue;
    const skill = await skillAt(root, folder);
    if (!skill) continue;
    found.push(skill);
    known.add(folder);
  }
  return found.sort((left, right) => left.relative.localeCompare(right.relative));
}

/** The manifest key of a discovered skill: its folder relative to the project root, with forward slashes. */
export function skillKey(skill: ProjectSkill): string {
  return toRepoPath(skill.relative);
}

/**
 * The URI the MCP server serves a skill at: the skill's own `uri`, or the `uriPrefix` of the
 * innermost source that contains it. Null when the manifest maps neither.
 */
export function manifestUri(manifest: ProjectManifest | null, key: string): string | null {
  const own = manifest?.skills?.[key]?.uri;
  if (own) return own;
  const sources = (manifest?.sources ?? [])
    .filter((source) => source.mcp && (key === source.path || key.startsWith(`${source.path}/`)))
    .sort((left, right) => right.path.length - left.path.length);
  const source = sources[0];
  if (!source?.mcp) return null;
  return skillUri(source.mcp.uriPrefix, key.slice(source.path.length + 1));
}

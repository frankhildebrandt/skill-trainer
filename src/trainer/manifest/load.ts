import fs from "node:fs/promises";
import path from "node:path";
import { parseDocument } from "yaml";
import { LocalizedError } from "../../shared/localized-error";
import { MANIFEST_FILE } from "../../shared/manifest/paths";
import { describeIssues, manifestSchema } from "../../shared/manifest/schema";
import type { ProjectManifest } from "../../shared/manifest/types";

const MAX_BYTES = 512 * 1024;

/** Absolute path of a project's manifest, whether or not it exists. */
export function manifestPath(workspace: string): string {
  return path.join(workspace, ...MANIFEST_FILE.split("/"));
}

/** Reads `.skill-trainer/project.yaml`. Null when the project has none; an invalid file throws. */
export async function loadManifest(workspace: string): Promise<ProjectManifest | null> {
  const text = await readManifestText(workspace);
  return text === null ? null : parseManifest(text);
}

/** The manifest's text, or null when the project has none. Oversized files are refused. */
export async function readManifestText(workspace: string): Promise<string | null> {
  const file = manifestPath(workspace);
  const stat = await fs.stat(file).catch(() => null);
  if (!stat?.isFile()) return null;
  if (stat.size > MAX_BYTES) throw new LocalizedError("project.manifestInvalid", { reason: `> ${MAX_BYTES} bytes` });
  return fs.readFile(file, "utf8");
}

/** Parses and validates manifest YAML; syntax and schema errors name the offending place. */
export function parseManifest(text: string): ProjectManifest {
  const document = parseDocument(text);
  const syntax = document.errors[0];
  if (syntax) throw new LocalizedError("project.manifestInvalid", { reason: syntax.message });
  const result = manifestSchema.safeParse(document.toJS());
  if (!result.success) throw new LocalizedError("project.manifestInvalid", { reason: describeIssues(result.error) });
  return result.data;
}

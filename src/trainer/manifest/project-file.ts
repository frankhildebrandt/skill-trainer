import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { LocalizedError } from "../../shared/localized-error";
import { MANIFEST_DIR } from "../../shared/manifest/paths";

/**
 * Writes one of the trainer's own files below `.skill-trainer/` of a project, replacing it in
 * one step. A symbolic link in place of the folder or the file is refused, so a project cannot
 * redirect the write elsewhere.
 */
export async function writeProjectFile(workspace: string, relative: string, content: string): Promise<void> {
  const folder = path.join(workspace, MANIFEST_DIR);
  const target = path.join(workspace, ...relative.split("/"));
  if (path.dirname(target) !== folder) throw new LocalizedError("project.fileOutside", { path: relative });
  await fs.mkdir(folder, { recursive: true });
  for (const entry of [folder, target]) {
    const stat = await fs.lstat(entry).catch(() => null);
    if (stat?.isSymbolicLink()) throw new LocalizedError("project.fileIsLink", { path: path.relative(workspace, entry) });
  }
  const staging = `${target}.${randomUUID()}.tmp`;
  await fs.writeFile(staging, content, { flag: "wx" });
  try {
    await fs.rename(staging, target);
  } catch (error) {
    await fs.rm(staging, { force: true });
    throw error;
  }
}

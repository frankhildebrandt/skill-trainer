import fs from "node:fs/promises";
import path from "node:path";
import { t } from "./locale";

/** Resolves a project path from the renderer and refuses anything that is not an existing folder. */
export async function projectFolder(workspacePath: unknown): Promise<string> {
  const resolved = path.resolve(String(workspacePath ?? ""));
  const stat = await fs.stat(resolved).catch(() => null);
  if (!stat?.isDirectory()) throw new Error(t("backend.chooseProjectFirst"));
  return resolved;
}

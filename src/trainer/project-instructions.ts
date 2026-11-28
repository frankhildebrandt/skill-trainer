import fs from "node:fs/promises";
import path from "node:path";

const MAX_CHARS = 32_768;

/**
 * The project's instruction file (such as AGENTS.md or CLAUDE.md) as a prompt preamble, for
 * agents whose own project settings are switched off. Missing files and symlinks give "".
 */
export async function readProjectInstructions(cwd: string, file: string): Promise<string> {
  const location = path.join(cwd, file);
  const stat = await fs.lstat(location).catch(() => null);
  if (!stat?.isFile()) return "";
  return `Project instructions (${file}):\n${(await fs.readFile(location, "utf8")).slice(0, MAX_CHARS)}\n\n`;
}

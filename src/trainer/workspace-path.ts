import fs from "node:fs/promises";
import path from "node:path";

/** A model-supplied path the file tools refuse; the message is shown to the model. */
export class UnsafePathError extends Error {
  override name = "UnsafePathError";
}

export interface WorkspacePath {
  /** Normalized virtual path with a leading slash, `/` for the workspace root. */
  posix: string;
  /** Absolute host path inside the workspace. */
  host: string;
}

/**
 * True for names git treats as its metadata directory: `.git` in any letter case, with
 * trailing dots or spaces, invisible format characters, or as the 8.3 short name `git~1`.
 */
export function isReservedName(name: string): boolean {
  const folded = name.replace(/\p{Cf}/gu, "").replace(/[. ]+$/, "").toLowerCase();
  return folded === ".git" || folded === "git~1";
}

/**
 * The single path resolver behind every model file tool. `root` must already be a realpath.
 * Paths are virtual (`/src/a.ts`), relative (`src/a.ts`) or absolute inside the root; backslashes
 * count as separators. Traversal, `.git` segments and symlinks on any existing ancestor are refused.
 */
export async function resolveWorkspacePath(root: string, input: unknown): Promise<WorkspacePath> {
  if (typeof input !== "string") throw new UnsafePathError("path must be a string");
  const parts = segments(root, input);
  const host = path.join(root, ...parts);
  assertContained(root, host);
  await assertNoSymlinks(root, parts);
  return { posix: parts.length === 0 ? "/" : `/${parts.join("/")}`, host };
}

/** Splits the input into checked segments relative to the root. */
function segments(root: string, input: string): string[] {
  const parts = stripRoot(root, input.replace(/\\/g, "/")).split("/").filter((part) => part.length > 0 && part !== ".");
  if (parts.includes("..")) throw new UnsafePathError("Path outside workspace");
  if (parts.some(isReservedName)) throw new UnsafePathError(".git paths are reserved for the harness");
  return parts;
}

/** Turns an absolute host path inside the root into a root-relative one; other inputs stay as they are. */
function stripRoot(root: string, input: string): string {
  const prefix = root.split(path.sep).join("/");
  if (input === prefix) return "";
  return input.startsWith(`${prefix}/`) ? input.slice(prefix.length + 1) : input;
}

function assertContained(root: string, host: string): void {
  const relative = path.relative(root, host);
  if (relative === ".." || relative.startsWith(`..${path.sep}`) || path.isAbsolute(relative)) {
    throw new UnsafePathError("Path outside workspace");
  }
}

/** Walks the existing part of the path with lstat so no tool follows a link out of the workspace. */
async function assertNoSymlinks(root: string, parts: string[]): Promise<void> {
  let current = root;
  for (const part of parts) {
    current = path.join(current, part);
    const stat = await fs.lstat(current).catch((error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT" || error.code === "ENOTDIR") return null;
      throw error;
    });
    if (!stat) return;
    if (stat.isSymbolicLink()) throw new UnsafePathError("Symlink paths are unavailable");
  }
}

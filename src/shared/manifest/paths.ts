/** Folder of the trainer's project files, relative to the project root. */
export const MANIFEST_DIR = ".skill-trainer";

/** The hand-maintained project manifest, relative to the project root. */
export const MANIFEST_FILE = `${MANIFEST_DIR}/project.yaml`;

/** The machine-written training state, relative to the project root. */
export const STATE_FILE = `${MANIFEST_DIR}/state.json`;

/**
 * True for a normalized path relative to the project root: forward slashes, no empty, `.` or
 * `..` segment, no leading or trailing slash. Such a path cannot leave the project.
 */
export function isRepoPath(value: string): boolean {
  if (!value || value.includes("\\") || value.includes("\0")) return false;
  return value.split("/").every((segment) => segment !== "" && segment !== "." && segment !== "..");
}

/** A path with the platform's separators as the forward-slash key the manifest uses. */
export function toRepoPath(relative: string): string {
  return relative.replace(/\\/g, "/").replace(/^\.\//, "").replace(/\/+$/, "");
}

/** Text edit operations the optimizer may apply to SKILL.md. */
export const EDIT_OPS = ["append", "insert_after", "replace", "delete"] as const;

export type EditOp = (typeof EDIT_OPS)[number];

/** File operations the optimizer may apply to other files of the skill folder. */
export const FILE_EDIT_OPS = ["write", "replace", "delete"] as const;

export type FileEditOp = (typeof FILE_EDIT_OPS)[number];

/** Narrows a parsed JSON value to a text edit operation. */
export function isEditOp(value: unknown): value is EditOp {
  return typeof value === "string" && (EDIT_OPS as readonly string[]).includes(value);
}

/** Narrows a parsed JSON value to a file operation. */
export function isFileEditOp(value: unknown): value is FileEditOp {
  return typeof value === "string" && (FILE_EDIT_OPS as readonly string[]).includes(value);
}

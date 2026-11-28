import type { Translate } from "@shared/i18n";
import { changedLines } from "@shared/text-diff";
import type { SessionSummary, SkillFile } from "@shared/types";

export interface FileChange {
  path: string;
  diff: string;
}

/**
 * Line diffs of every skill file except SKILL.md between original and best skill, sorted by
 * path. Binary files and executable-bit changes are described instead of diffed.
 */
export function fileChanges(summary: SessionSummary, t: Translate): FileChange[] {
  const left = summary.originalFiles;
  const right = summary.bestFiles;
  const paths = [...new Set([...left.map((file) => file.path), ...right.map((file) => file.path)])].sort();
  const changes: FileChange[] = [];
  for (const path of paths) {
    if (path === "SKILL.md") continue;
    const before = left.find((file) => file.path === path);
    const after = right.find((file) => file.path === path);
    if (sameFile(before, after)) continue;
    changes.push({ path, diff: describeChange(before, after, t) });
  }
  return changes;
}

/** Diff text of one changed file, or a note for binary files and mode changes. */
function describeChange(before: SkillFile | undefined, after: SkillFile | undefined, t: Translate): string {
  if (!before?.text && !after?.text && (before?.base64 || after?.base64)) return t("app.binaryChanged");
  const mode = Boolean(before?.executable) !== Boolean(after?.executable)
    ? `\n${t("app.executableMode", { value: t(after?.executable ? "app.yes" : "app.no") })}`
    : "";
  return `${changedLines(before?.text ?? "", after?.text ?? "") || t("app.changed")}${mode}`;
}

/** True when content and executable bit are equal; a missing file equals an empty one. */
function sameFile(left: SkillFile | undefined, right: SkillFile | undefined): boolean {
  return (left?.text ?? "") === (right?.text ?? "") && (left?.base64 ?? "") === (right?.base64 ?? "") && Boolean(left?.executable) === Boolean(right?.executable);
}

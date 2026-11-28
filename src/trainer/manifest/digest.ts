import { createHash } from "node:crypto";
import type { ScenarioFields } from "../../shared/manifest/scenario-fields";
import type { SkillFile } from "../../shared/types";

/** `sha256:<hex>` over raw bytes, the digest form SEP-2640 uses for skill resources. */
export function digestOf(bytes: Buffer | string): string {
  return `sha256:${createHash("sha256").update(bytes).digest("hex")}`;
}

/**
 * One digest for a whole skill folder: the digest of every file's path and content digest, in
 * path order. It changes when a file is added, removed, renamed or edited.
 */
export function skillDigest(files: SkillFile[]): string {
  const lines = files
    .map((file) => `${file.path}\0${digestOf(file.base64 !== undefined ? Buffer.from(file.base64, "base64") : file.text)}`)
    .sort();
  return digestOf(lines.join("\n"));
}

/** Digest of a scenario's task, extra tasks and verification. */
export function scenarioDigest(fields: ScenarioFields): string {
  const { task, extraTasks, verifyMode, verifyCommand, gateOnEmptyRepo } = fields;
  return digestOf(JSON.stringify([task, extraTasks, verifyMode, verifyMode === "command" ? verifyCommand : "", gateOnEmptyRepo]));
}

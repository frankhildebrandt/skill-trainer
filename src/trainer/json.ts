import type { Translate } from "../shared/i18n";
import { LocalizedError, localizedMessage } from "../shared/localized-error";
import { firstJsonObject, jsonObjects } from "../shared/json-object";
import type { EditOp, FileEdit, SkillEdit } from "../shared/types";
import { sanitizeRelative } from "./skill-bundle";

const OPS: EditOp[] = ["append", "insert_after", "replace", "delete"];

export interface Proposal {
  reasoning: string;
  edits: SkillEdit[];
  files?: FileEdit[];
  slow: string | null;
}

export function extractJson(text: string): unknown {
  const raw = firstJsonObject(text);
  if (!raw) throw new LocalizedError("diagnostics.noJsonObject");
  return JSON.parse(raw) as unknown;
}

/** Parses the first JSON object in `text` that has the shape of a proposal. */
export function extractProposal(text: string): Proposal {
  let found = false;
  for (const raw of jsonObjects(text)) {
    found = true;
    const value: unknown = JSON.parse(raw);
    if (hasProposalShape(value)) return parseProposal(value);
  }
  throw new LocalizedError(found ? "diagnostics.notProposal" : "diagnostics.noJsonObject");
}

/** Localized reason why `text` holds no usable proposal, or null when it does. */
export function proposalProblem(text: string, t: Translate): string | null {
  try {
    extractProposal(text);
    return null;
  } catch (err) {
    return localizedMessage(err, t);
  }
}

/** Normalizes a proposal object; rejects objects without reasoning, edits or files. */
export function parseProposal(value: unknown): Proposal {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    throw new LocalizedError("diagnostics.responseNotObject");
  }
  if (!hasProposalShape(value)) throw new LocalizedError("diagnostics.notProposal");
  const record = value as Record<string, unknown>;
  const reasoning = typeof record.reasoning === "string" ? record.reasoning.trim() : "";
  const slow = typeof record.slow === "string" && record.slow.trim() ? record.slow.trim() : null;
  const edits = Array.isArray(record.edits) ? record.edits.flatMap(parseEdit) : [];
  const files = Array.isArray(record.files) ? record.files.flatMap(parseFileEdit) : [];
  return { reasoning, edits, files, slow };
}

function hasProposalShape(value: unknown): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const record = value as Record<string, unknown>;
  return typeof record.reasoning === "string" || Array.isArray(record.edits) || Array.isArray(record.files);
}

function parseEdit(value: unknown): SkillEdit[] {
  if (!value || typeof value !== "object") return [];
  const record = value as Record<string, unknown>;
  const op = record.op;
  if (typeof op !== "string" || !OPS.includes(op as EditOp)) return [];
  const content = typeof record.content === "string" ? record.content : "";
  const target = typeof record.target === "string" ? record.target : "";
  const why = typeof record.why === "string" ? record.why : undefined;
  return [{ op: op as EditOp, content, target, why }];
}

function parseFileEdit(value: unknown): FileEdit[] {
  if (!value || typeof value !== "object") return [];
  const record = value as Record<string, unknown>;
  const op = record.op === "write" || record.op === "replace" || record.op === "delete" ? record.op : null;
  if (!op || typeof record.path !== "string") return [];
  const relative = sanitizeRelative(record.path);
  if (!relative) return [];
  const content = typeof record.content === "string" ? record.content : "";
  const target = typeof record.target === "string" ? record.target : undefined;
  const why = typeof record.why === "string" ? record.why : undefined;
  const executable = typeof record.executable === "boolean" ? record.executable : undefined;
  return [{ op, path: relative, content, target, why, ...(executable === undefined ? {} : { executable }) }];
}

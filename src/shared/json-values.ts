/** A parsed JSON object whose fields are not checked yet. */
export type JsonRecord = Record<string, unknown>;

/** True for a plain JSON object, not null and not an array. */
export function isRecord(value: unknown): value is JsonRecord {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

/** The value as an object to read fields from; empty for anything else. */
export function asRecord(value: unknown): JsonRecord {
  return isRecord(value) ? value : {};
}

/** The string when it has visible text, else undefined. */
export function filledText(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

/** The value when it is a finite number, else undefined. */
export function finiteNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

import { restoreConnection, type Connection } from "./connection";
import { finiteNumber, filledText, type JsonRecord } from "./json-values";
import { DEFAULT_TAB, DEFAULT_TRAINING } from "./settings";

const TRAINING_KEYS = Object.keys(DEFAULT_TRAINING);
const ASSIGNMENT_KEYS = Object.keys(DEFAULT_TAB).filter((key) => key !== "target" && key !== "optimizer" && key !== "overrides");

/**
 * Migration 1 → 2. Version 1 is the flat form that older apps saved as `settings.json`
 * and wrote as a session's `request.json`. Its `provider` (a kind string, a config, or
 * missing for Cursor) becomes the only connection, and both roles point to it.
 */
export function migrateFlatForm(record: JsonRecord): JsonRecord {
  const connection = restoreConnection(record.provider);
  const { defaults, tab } = splitFlatFields(record);
  return {
    version: 2,
    connections: [connection],
    defaults,
    tab: { ...tab, target: roleOf(connection, record.targetModel), optimizer: roleOf(connection, record.optimizerModel) },
  };
}

/**
 * Sorts flat training and assignment fields into their sections and renames fields of
 * older versions: `auftrag` → `task`, millisecond timeouts → minutes and seconds, and a
 * list of extra tasks → one task per line. Missing values stay missing.
 */
export function splitFlatFields(record: JsonRecord): { defaults: JsonRecord; tab: JsonRecord } {
  return {
    defaults: { ...pick(record, TRAINING_KEYS), attemptTimeoutMin: minutes(record), verifyTimeoutSec: seconds(record) },
    tab: { ...pick(record, ASSIGNMENT_KEYS), task: filledText(record.task) ?? record.auftrag, extraTasks: extraTasks(record.extraTasks) },
  };
}

function roleOf(connection: Connection, model: unknown): JsonRecord {
  return { connectionId: connection.id, model };
}

function pick(record: JsonRecord, keys: readonly string[]): JsonRecord {
  return Object.fromEntries(keys.filter((key) => key in record).map((key) => [key, record[key]]));
}

function minutes(record: JsonRecord): number | undefined {
  const milliseconds = finiteNumber(record.attemptTimeoutMs);
  return finiteNumber(record.attemptTimeoutMin) ?? (milliseconds === undefined ? undefined : Math.max(1, Math.round(milliseconds / 60_000)));
}

function seconds(record: JsonRecord): number | undefined {
  const milliseconds = finiteNumber(record.verifyTimeoutMs);
  return finiteNumber(record.verifyTimeoutSec) ?? (milliseconds === undefined ? undefined : Math.max(1, Math.round(milliseconds / 1000)));
}

function extraTasks(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  return value.filter((line): line is string => typeof line === "string" && line.trim().length > 0).join("\n");
}

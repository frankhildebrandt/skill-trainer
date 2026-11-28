import { isRecord, type JsonRecord } from "./json-values";
import { SETTINGS_VERSION, type SettingsFile } from "./settings";
import { migrateFlatForm } from "./settings-legacy";
import { parseSettings } from "./settings-parse";

/** One migration step: turns the layout of version N into the layout of version N + 1. */
type Migration = (record: JsonRecord) => JsonRecord;

/** Migration steps by the version they start from; files without `version` are version 1. */
const MIGRATIONS: Partial<Record<number, Migration>> = {
  1: migrateFlatForm,
};

/**
 * Turns any `settings.json` this app ever wrote into the current layout: migrates older
 * versions step by step, then repairs missing or invalid values with defaults. Null for
 * values that are no settings and for versions newer than this app.
 */
export function restoreSettings(raw: unknown): SettingsFile | null {
  if (!isRecord(raw)) return null;
  let version = versionOf(raw);
  if (version === null) return null;
  let record = raw;
  for (; version < SETTINGS_VERSION; version += 1) {
    const migrate = MIGRATIONS[version];
    if (!migrate) return null;
    record = migrate(record);
  }
  return parseSettings(record);
}

/** The layout version of a record: 1 without the field, null when it is not a known version. */
function versionOf(record: JsonRecord): number | null {
  if (record.version === undefined) return 1;
  const { version } = record;
  return typeof version === "number" && Number.isInteger(version) && version >= 1 && version <= SETTINGS_VERSION ? version : null;
}

import { restoreConnection } from "../shared/connection";
import type { ResolvedRole } from "../shared/form-state";
import { asRecord, isRecord, type JsonRecord } from "../shared/json-values";
import { SETTINGS_VERSION, type SettingsFile } from "../shared/settings";
import { splitFlatFields } from "../shared/settings-legacy";
import { restoreSettings } from "../shared/settings-restore";
import type { NormalizedTrain } from "./config";

/** Version of a session's `request.json`; unversioned files are the flat form of version 1. */
export const SESSION_RECORD_VERSION = 2;

/** A session's `request.json`: the normalized configuration with each role's resolved connection. */
export type SessionRecord = Omit<NormalizedTrain, "connection" | "targetModel" | "optimizerModel"> & {
  version: typeof SESSION_RECORD_VERSION;
  target: ResolvedRole;
  optimizer: ResolvedRole;
};

/** The reproducible record of a session's configuration; it names key variables, never keys. */
export function sessionRecord(config: NormalizedTrain): SessionRecord {
  const { connection: raw, targetModel, optimizerModel, ...rest } = config;
  const connection = restoreConnection(raw);
  return { version: SESSION_RECORD_VERSION, ...rest, target: { connection, model: targetModel }, optimizer: { connection, model: optimizerModel } };
}

/**
 * The settings a session's `request.json` describes, for restoring its form. Reads the
 * current record and every older, unversioned form; null for anything else.
 */
export function restoreSessionRequest(raw: unknown): SettingsFile | null {
  if (!isRecord(raw)) return null;
  if (raw.version === undefined) return restoreSettings(raw);
  if (raw.version !== SESSION_RECORD_VERSION) return null;
  return restoreSettings(settingsOfRecord(raw));
}

/** Turns a version 2 record into the settings layout: its connections, defaults and assignment. */
function settingsOfRecord(record: JsonRecord): JsonRecord {
  const target = asRecord(record.target);
  const optimizer = asRecord(record.optimizer);
  const targetConnection = restoreConnection(target.connection);
  const optimizerConnection = restoreConnection(optimizer.connection);
  const { defaults, tab } = splitFlatFields(record);
  return {
    version: SETTINGS_VERSION,
    connections: [targetConnection, optimizerConnection],
    defaults,
    tab: {
      ...tab,
      target: { connectionId: targetConnection.id, model: target.model },
      optimizer: { connectionId: optimizerConnection.id, model: optimizer.model },
    },
  };
}

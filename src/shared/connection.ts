import { asRecord, filledText } from "./json-values";
import { PROVIDERS, restoreProvider, type ProviderConfig, type ProviderKind } from "./provider";

/**
 * A named provider connection shared by all training tabs. Several connections may use the
 * same kind, for example two OpenAI-compatible servers. Only the name of the key variable
 * is stored; the key itself stays in the environment.
 */
export interface Connection extends Required<ProviderConfig> {
  id: string;
  name: string;
}

/** A connection with the provider's preset endpoint, named after the product. */
export function presetConnection(kind: ProviderKind, id: string = kind): Connection {
  const { label, baseUrl, apiKeyEnv } = PROVIDERS[kind];
  return { id, name: label, kind, baseUrl, apiKeyEnv };
}

/**
 * Restores a saved connection or an older provider value (a kind string or a
 * `ProviderConfig`). Unknown fields, inline keys included, are dropped.
 */
export function restoreConnection(raw: unknown): Connection {
  const provider = restoreProvider(raw);
  const preset = presetConnection(provider.kind);
  const record = asRecord(raw);
  return {
    id: filledText(record.id) ?? preset.id,
    name: filledText(record.name) ?? preset.name,
    kind: provider.kind,
    baseUrl: provider.baseUrl ?? preset.baseUrl,
    apiKeyEnv: provider.apiKeyEnv ?? preset.apiKeyEnv,
  };
}

/** Restores a saved connection list: the first connection of each id wins; never empty. */
export function restoreConnections(raw: unknown): Connection[] {
  const restored = Array.isArray(raw) ? raw.map(restoreConnection) : [];
  const unique = restored.filter((connection, index) => restored.findIndex((other) => other.id === connection.id) === index);
  return unique.length > 0 ? unique : [presetConnection("cursor")];
}

/** The connection with this id; the first one, or the Cursor preset, when it is missing. */
export function connectionFor(connections: readonly Connection[], id: string): Connection {
  return connections.find((connection) => connection.id === id) ?? connections[0] ?? presetConnection("cursor");
}

/** The first connection of a kind, or a new preset one appended under an unused id. */
export function ensureConnection(connections: Connection[], kind: ProviderKind): { connections: Connection[]; connection: Connection } {
  const existing = connections.find((connection) => connection.kind === kind);
  if (existing) return { connections, connection: existing };
  const connection = presetConnection(kind, unusedId(connections, kind));
  return { connections: [...connections, connection], connection };
}

/** The list with `connection` in place of the one with its id, or appended when it is new. */
export function replaceConnection(connections: readonly Connection[], connection: Connection): Connection[] {
  if (!connections.some((item) => item.id === connection.id)) return [...connections, connection];
  return connections.map((item) => (item.id === connection.id ? connection : item));
}

/** `base`, or `base-2`, `base-3` … whichever no connection uses yet. */
export function unusedId(connections: readonly Connection[], base: string): string {
  const taken = new Set(connections.map((connection) => connection.id));
  let id = base;
  for (let suffix = 2; taken.has(id); suffix += 1) id = `${base}-${suffix}`;
  return id;
}

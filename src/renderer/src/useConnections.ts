import { useState } from "react";
import { addConnection, connectionFor, removeConnection, replaceConnection } from "@shared/connection";
import type { ProviderKind } from "@shared/provider";
import { DEFAULT_SETTINGS } from "@shared/settings";
import type { Connection } from "@shared/types";
import type { ConnectionMove } from "./role-form";

/** The app-wide connections and the last move of roles that the tabs still have to apply. */
export interface ConnectionList {
  connections: Connection[];
  move: ConnectionMove | null;
  /** Replaces the whole list, as after loading the settings or opening a scenario. */
  replaceAll: (connections: Connection[]) => void;
  /** Saves an edited connection; a changed provider kind clears the models of the roles on it. */
  update: (connection: Connection) => void;
  /** Appends a preset connection of the kind and returns it. */
  add: (kind: ProviderKind) => Connection;
  /** Deletes a connection and moves the roles on it to `replacementId`. */
  remove: (id: string, replacementId: string) => void;
}

/**
 * The connections the settings page edits and every tab chooses from. Changes that affect the
 * roles of open tabs are published as a `move` for the tabs to apply.
 */
export function useConnections(): ConnectionList {
  const [connections, setConnections] = useState<Connection[]>(DEFAULT_SETTINGS.connections);
  const [move, setMove] = useState<ConnectionMove | null>(null);

  function update(connection: Connection) {
    const before = connections.find((item) => item.id === connection.id);
    setConnections(replaceConnection(connections, connection));
    if (before && before.kind !== connection.kind) setMove({ from: connection.id, to: connection.id, keepModel: false });
  }

  function add(kind: ProviderKind): Connection {
    const added = addConnection(connections, kind);
    setConnections(added.connections);
    return added.connection;
  }

  function remove(id: string, replacementId: string) {
    const remaining = removeConnection(connections, id);
    if (remaining === connections) return;
    const replacement = connectionFor(remaining, replacementId);
    setConnections(remaining);
    setMove({ from: id, to: replacement.id, keepModel: replacement.kind === connectionFor(connections, id).kind });
  }

  return { connections, move, replaceAll: setConnections, update, add, remove };
}

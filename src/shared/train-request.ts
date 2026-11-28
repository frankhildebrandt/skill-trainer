import { connectionFor, replaceConnection, type Connection } from "./connection";
import type { FormState, ResolvedRole, RoleRef, TrainRequest } from "./form-state";
import { settingsFromForm, type SettingsFile } from "./settings";

/** The request that starts a session for a tab's form: each role carries its connection. */
export function resolveRequest(form: FormState, connections: readonly Connection[]): TrainRequest {
  return { ...form, target: resolveRole(form.target, connections), optimizer: resolveRole(form.optimizer, connections) };
}

/** The settings to save when a session starts: the request's form, its connections merged into the saved ones. */
export function settingsFromRequest(saved: SettingsFile | null, request: TrainRequest): SettingsFile {
  const { target, optimizer } = request;
  const connections = [target.connection, optimizer.connection].reduce(replaceConnection, saved?.connections ?? []);
  return settingsFromForm(connections, { ...request, scenarioId: request.scenarioId ?? "", target: refOf(target), optimizer: refOf(optimizer) });
}

function resolveRole(role: RoleRef, connections: readonly Connection[]): ResolvedRole {
  return { connection: connectionFor(connections, role.connectionId), model: role.model };
}

function refOf(role: ResolvedRole): RoleRef {
  return { connectionId: role.connection.id, model: role.model };
}

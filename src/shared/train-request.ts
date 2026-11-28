import { connectionFor, replaceConnection, type Connection } from "./connection";
import type { FormState, ResolvedRole, RoleRef, TrainRequest } from "./form-state";
import { DEFAULT_TRAINING, settingsFile, trainingOf, type SettingsFile } from "./settings";
import { overridesAgainst } from "./training-overrides";

/** The request that starts a session for a tab's resolved form: each role carries its connection. */
export function resolveRequest(form: FormState, connections: readonly Connection[]): TrainRequest {
  const request: TrainRequest & Partial<Pick<FormState, "overrides">> = {
    ...form,
    target: resolveRole(form.target, connections),
    optimizer: resolveRole(form.optimizer, connections),
  };
  delete request.overrides;
  return request;
}

/**
 * The settings to save when a session starts: the saved defaults stay, the request's
 * connections are merged into the saved ones, and its training values that differ from the
 * defaults become the tab's overrides.
 */
export function settingsFromRequest(saved: SettingsFile | null, request: TrainRequest): SettingsFile {
  const { target, optimizer } = request;
  const connections = [target.connection, optimizer.connection].reduce(replaceConnection, saved?.connections ?? []);
  const defaults = saved?.defaults ?? DEFAULT_TRAINING;
  const tab = {
    ...request,
    scenarioId: request.scenarioId ?? "",
    target: refOf(target),
    optimizer: refOf(optimizer),
    overrides: overridesAgainst(defaults, trainingOf(request)),
  };
  return settingsFile(connections, defaults, tab);
}

function resolveRole(role: RoleRef, connections: readonly Connection[]): ResolvedRole {
  return { connection: connectionFor(connections, role.connectionId), model: role.model };
}

function refOf(role: ResolvedRole): RoleRef {
  return { connectionId: role.connection.id, model: role.model };
}

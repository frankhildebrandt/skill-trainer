import type { Connection, RoleRef, TabAssignment } from "@shared/types";

/** The two model roles of a training tab. */
export type RoleName = "target" | "optimizer";

const ROLES: readonly RoleName[] = ["target", "optimizer"];

/** The roles of a tab, the only part of it the role helpers read and change. */
type Roles = Pick<TabAssignment, "target" | "optimizer">;

/**
 * Roles of every tab that leave the connection `from` for `to`, for example because `from` was
 * deleted or changed its kind. `keepModel` is false when the models of `from` do not fit `to`.
 */
export interface ConnectionMove {
  from: string;
  to: string;
  keepModel: boolean;
}

/** A provider the title bar shows; the role is named only when the roles use different providers. */
export interface TitleBarConnection {
  role?: RoleName;
  connection: Connection;
}

/** True while the optimizer uses the target model's connection, so it follows the target's provider. */
export function followsTarget(form: Roles): boolean {
  return form.optimizer.connectionId === form.target.connectionId;
}

/** Moves a role to a connection with a new model; a following optimizer moves along with the target model. */
export function assignConnection<T extends Roles>(form: T, role: RoleName, connectionId: string, model: string): T {
  const ref = { connectionId, model };
  if (role === "optimizer") return { ...form, optimizer: ref };
  return { ...form, target: ref, optimizer: followsTarget(form) ? ref : form.optimizer };
}

/** Fills the empty model of a role on this connection with `model`; anything else stays as it is. */
export function withDefaultModel<T extends Roles>(form: T, role: RoleName, connectionId: string, model: string): T {
  const current = form[role];
  if (current.connectionId !== connectionId || current.model) return form;
  return { ...form, [role]: { ...current, model } };
}

/** True when the tab measures a skill, so the target model takes part. */
export function fineTunes(form: Pick<TabAssignment, "workflow" | "trainAfterDraft">): boolean {
  return form.workflow === "train" || form.trainAfterDraft;
}

/** The role whose model and connection "fill with model" uses: the target model when the tab fine-tunes. */
export function deriveRole(form: Pick<TabAssignment, "workflow" | "trainAfterDraft">): RoleName {
  return fineTunes(form) ? "target" : "optimizer";
}

/**
 * The providers of the roles a tab uses, for the title bar. Without fine-tuning only the
 * optimizer runs; two roles of the same provider kind show as one.
 */
export function titleBarConnections(target: Connection, optimizer: Connection, fineTune: boolean): TitleBarConnection[] {
  if (!fineTune) return [{ connection: optimizer }];
  if (target.kind === optimizer.kind) return [{ connection: target }];
  return [{ role: "target", connection: target }, { role: "optimizer", connection: optimizer }];
}

/** The roles of a tab that use the connection. */
export function rolesOn(form: Roles, connectionId: string): RoleName[] {
  return ROLES.filter((role) => form[role].connectionId === connectionId);
}

/** The tab with every role on `move.from` moved to `move.to`; unchanged when no role uses it. */
export function moveRoles<T extends Roles>(form: T, move: ConnectionMove): T {
  const moved = rolesOn(form, move.from);
  if (moved.length === 0) return form;
  const next = { ...form };
  for (const role of moved) next[role] = movedRef(form[role], move);
  return next;
}

function movedRef(ref: RoleRef, move: ConnectionMove): RoleRef {
  return { connectionId: move.to, model: move.keepModel ? ref.model : "" };
}

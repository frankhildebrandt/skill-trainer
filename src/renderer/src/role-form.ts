import type { Connection, FormState } from "@shared/types";

/** The two model roles of a training tab. */
export type RoleName = "target" | "optimizer";

/** A provider the title bar shows; the role is named only when the roles use different providers. */
export interface TitleBarConnection {
  role?: RoleName;
  connection: Connection;
}

/** True while the optimizer uses the target model's connection, so it follows the target's provider. */
export function followsTarget(form: Pick<FormState, "target" | "optimizer">): boolean {
  return form.optimizer.connectionId === form.target.connectionId;
}

/** Moves a role to a connection with a new model; a following optimizer moves along with the target model. */
export function assignConnection(form: FormState, role: RoleName, connectionId: string, model: string): FormState {
  const ref = { connectionId, model };
  if (role === "optimizer") return { ...form, optimizer: ref };
  return { ...form, target: ref, optimizer: followsTarget(form) ? ref : form.optimizer };
}

/** Fills the empty model of a role on this connection with `model`; anything else stays as it is. */
export function withDefaultModel(form: FormState, role: RoleName, connectionId: string, model: string): FormState {
  const current = form[role];
  if (current.connectionId !== connectionId || current.model) return form;
  return { ...form, [role]: { ...current, model } };
}

/** True when the tab measures a skill, so the target model takes part. */
export function fineTunes(form: Pick<FormState, "workflow" | "trainAfterDraft">): boolean {
  return form.workflow === "train" || form.trainAfterDraft;
}

/** The role whose model and connection "fill with model" uses: the target model when the tab fine-tunes. */
export function deriveRole(form: Pick<FormState, "workflow" | "trainAfterDraft">): RoleName {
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

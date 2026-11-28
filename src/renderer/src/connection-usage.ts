import type { TabAssignment } from "@shared/types";
import { rolesOn, type RoleName } from "./role-form";

/** A training tab as the settings page sees it: its title and the roles it assigns. */
export interface TabRoles {
  id: string;
  label: string;
  form: Pick<TabAssignment, "target" | "optimizer">;
}

/** A tab that uses a connection, with the roles that do. */
export interface ConnectionUser {
  id: string;
  label: string;
  roles: RoleName[];
}

/** The tabs whose roles use the connection, in tab order; a delete has to move these roles. */
export function connectionUsers(tabs: readonly TabRoles[], connectionId: string): ConnectionUser[] {
  return tabs
    .map((tab) => ({ id: tab.id, label: tab.label, roles: rolesOn(tab.form, connectionId) }))
    .filter((user) => user.roles.length > 0);
}

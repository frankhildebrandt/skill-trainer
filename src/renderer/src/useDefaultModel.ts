import { useEffect, type Dispatch, type SetStateAction } from "react";
import type { ModelOption, TabAssignment } from "@shared/types";
import { withDefaultModel, type RoleName } from "./role-form";

/**
 * Fills an empty model of a role with the first catalog model of the role's connection once
 * the catalog arrives. Nothing changes while the tab is busy or after the role switched to
 * another connection.
 */
export function useDefaultModel(
  role: RoleName,
  models: ModelOption[],
  connectionId: string,
  busy: boolean,
  setForm: Dispatch<SetStateAction<TabAssignment>>,
): void {
  useEffect(() => {
    const model = models[0]?.id;
    if (!model || busy) return;
    setForm((prev) => withDefaultModel(prev, role, connectionId, model));
  }, [role, models, connectionId, busy, setForm]);
}

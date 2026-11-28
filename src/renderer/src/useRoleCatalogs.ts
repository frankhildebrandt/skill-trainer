import type { Connection } from "@shared/types";
import { roleCatalog, type RoleCatalog } from "./role-catalog";
import type { RoleName } from "./role-form";
import { useEndpointModels } from "./useEndpointModels";
import type { ProviderCatalogs } from "./useProviderCatalogs";

/**
 * The model catalog of each role on its own connection. An optimizer on the target model's
 * connection reuses the target's catalog, so an endpoint is listed only once.
 */
export function useRoleCatalogs(target: Connection, optimizer: Connection, catalogs: ProviderCatalogs): Record<RoleName, RoleCatalog> {
  const shared = target.id === optimizer.id;
  const targetEndpoint = useEndpointModels(target);
  const optimizerEndpoint = useEndpointModels(shared ? null : optimizer);
  const targetCatalog = roleCatalog(target, catalogs, targetEndpoint);
  return { target: targetCatalog, optimizer: shared ? targetCatalog : roleCatalog(optimizer, catalogs, optimizerEndpoint) };
}

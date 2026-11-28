import { isSignInProvider } from "@shared/provider";
import type { Connection, ModelOption } from "@shared/types";
import type { ProviderCatalogs } from "./useProviderCatalogs";

/** The models a role can choose from on its connection. */
export interface RoleCatalog {
  models: ModelOption[];
  error: string;
  /** Key-based connections accept any model ID; their list only suggests. */
  custom: boolean;
}

const NO_MODELS: ModelOption[] = [];

/** The shared catalog of a sign-in provider, or the endpoint listing of a key-based connection. */
export function roleCatalog(connection: Connection, catalogs: ProviderCatalogs, endpoint: { models: ModelOption[]; error: string }): RoleCatalog {
  if (!isSignInProvider(connection.kind)) return { models: endpoint.models, error: endpoint.error, custom: true };
  const catalog = catalogs[connection.kind];
  return { models: catalog.models, error: catalog.error ?? "", custom: false };
}

/** Models that may fill an empty role: only fixed catalogs, never suggestions of a key-based endpoint. */
export function defaultCandidates(catalog: RoleCatalog): ModelOption[] {
  return catalog.custom ? NO_MODELS : catalog.models;
}

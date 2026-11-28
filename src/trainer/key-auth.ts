import type { Translate } from "../shared/i18n";
import { LocalizedError } from "../shared/localized-error";
import type { ProviderConfig } from "../shared/provider";
import type { AuthStatus } from "../shared/types";
import { markSecretEnv } from "./child-env";
import { checkedKeyEnv } from "./provider-endpoint";

/**
 * Endpoint providers are authenticated when their key variable, if any, is set. The variable is
 * marked secret so child processes never inherit it; a malformed name throws.
 */
export function readKeyAuth(provider: ProviderConfig, t: Translate): AuthStatus {
  const env = checkedKeyEnv(provider.apiKeyEnv);
  if (env) markSecretEnv(env);
  const authenticated = !env || Boolean(process.env[env]?.trim());
  return { state: authenticated ? "logged-in" : "logged-out", email: null, via: env && authenticated ? "env" : "none",
    ...(!authenticated ? { message: t("provider.missingKey", { name: env! }) } : {}) };
}

/** The key from the configured variable, or undefined when none is configured; see `requireApiKey`. */
export function readApiKey(apiKeyEnv: string | undefined): string | undefined {
  return apiKeyEnv?.trim() ? requireApiKey(apiKeyEnv) : undefined;
}

/**
 * The trimmed key from the named variable, which is marked secret so child processes never
 * inherit it. A malformed name or an unset variable throws a localized error.
 */
export function requireApiKey(apiKeyEnv: string): string {
  const env = checkedKeyEnv(apiKeyEnv) ?? "";
  markSecretEnv(env);
  const key = process.env[env]?.trim();
  if (!key) throw new LocalizedError("provider.missingKey", { name: env });
  return key;
}

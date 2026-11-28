import type { Translate } from "../shared/i18n";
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

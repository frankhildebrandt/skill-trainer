import { describeProvider, isKnownProvider, restoreProvider, type ProviderConfig } from "../shared/provider";
import type { AuthStatus, ModelOption } from "../shared/types";
import { providerFor, type InferenceProvider } from "../trainer/providers";
import { explain } from "./errors";
import { t } from "./locale";

/** Validates a provider value from the renderer; absent means Cursor. */
export function parseProvider(value: unknown): ProviderConfig {
  if (!isKnownProvider(value)) throw new Error(t("trainer.unknownProvider"));
  return restoreProvider(value);
}

/** The provider's account or key state; a failure to read it becomes an error state. */
export async function readAuth(provider: InferenceProvider): Promise<AuthStatus> {
  try {
    return await provider.authStatus(t);
  } catch (error) {
    return { state: "error", email: null, via: "none", message: explain(error).message };
  }
}

/** Runs the provider's browser sign-in if it has one, then reports the resulting state. */
export async function signIn(provider: InferenceProvider, openBrowser: (url: string) => Promise<unknown>): Promise<AuthStatus> {
  const status = await provider.login?.(openBrowser);
  return status ?? readAuth(provider);
}

/** The provider's catalog; when it cannot be loaded, its default model (if any) and the reason. */
export async function listModels(config: ProviderConfig): Promise<{ models: ModelOption[]; error?: string }> {
  try {
    return { models: await providerFor(config).listModels() };
  } catch (error) {
    const fallback = describeProvider(config.kind).defaultModel;
    return { models: fallback ? [{ ...fallback }] : [], error: explain(error).message };
  }
}

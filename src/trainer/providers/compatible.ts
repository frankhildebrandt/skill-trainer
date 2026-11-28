import type { ProviderConfig } from "../../shared/provider";
import { deriveFieldsWithCompatible, proposeWithCompatible } from "../compatible-runner";
import { readKeyAuth } from "../key-auth";
import { executeCompatibleAgent, listCompatibleModels } from "../openai-runner";
import type { InferenceProvider } from "./types";

/** Any OpenAI-compatible chat completions endpoint, such as OpenAI, OpenRouter or a local server. */
export function compatibleProvider(config: ProviderConfig): InferenceProvider {
  return {
    execute: (input) => executeCompatibleAgent({ ...input, provider: config }),
    propose: (input) => proposeWithCompatible({ ...input, provider: config }),
    deriveFields: (input) => deriveFieldsWithCompatible({ ...input, provider: config }),
    authStatus: async (t) => readKeyAuth(config, t),
    listModels: () => listCompatibleModels(config),
  };
}

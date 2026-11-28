import type { ProviderConfig } from "../shared/provider";
import { deriveFieldsWithAgent, proposeWithAgent } from "./agent-completion";
import { executeCompatibleAgent } from "./openai-runner";

type Endpoint = { provider: ProviderConfig };

/** Proposes skill edits through an OpenAI-compatible endpoint; drafts must read the project first. */
export function proposeWithCompatible(input: Parameters<typeof proposeWithAgent>[1] & Endpoint) {
  return proposeWithAgent((request) => executeCompatibleAgent({ ...request, provider: input.provider }), input);
}

/** Reads the selected skill through an OpenAI-compatible endpoint, without tools, and returns localized form fields. */
export function deriveFieldsWithCompatible(input: Parameters<typeof deriveFieldsWithAgent>[1] & Endpoint) {
  return deriveFieldsWithAgent((request) => executeCompatibleAgent({ ...request, provider: input.provider }), input);
}

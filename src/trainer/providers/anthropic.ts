import { CLAUDE_DEFAULT_MODEL, PROVIDERS, type ProviderConfig } from "../../shared/provider";
import type { ModelOption } from "../../shared/types";
import { deriveFieldsWithAgent, proposeWithAgent, type CompletionAgent } from "../agent-completion";
import { executeClaudeAgent } from "../claude-runner";
import { readKeyAuth } from "../key-auth";
import type { InferenceProvider } from "./types";

/** Offered Claude models; any other model ID can be entered in the form. */
const MODELS: readonly ModelOption[] = [
  CLAUDE_DEFAULT_MODEL,
  { id: "claude-sonnet-5-5", label: "Claude Sonnet 5.5" },
  { id: "claude-haiku-5-5", label: "Claude Haiku 5.5" },
  { id: "claude-fable-5-2", label: "Claude Fable 5.2" },
];

/**
 * Anthropic Claude through the Claude Agent SDK, authenticated only with an API key. An empty
 * key variable setting means the preset ANTHROPIC_API_KEY. There is no sign-in: Anthropic does
 * not allow third-party apps to offer claude.ai login or subscription limits.
 */
export function anthropicProvider(config: ProviderConfig): InferenceProvider {
  const apiKeyEnv = config.apiKeyEnv?.trim() || PROVIDERS.anthropic.apiKeyEnv;
  const agent: CompletionAgent = (request) => executeClaudeAgent({ ...request, apiKeyEnv });
  return {
    execute: agent,
    propose: (input) => proposeWithAgent(agent, input),
    deriveFields: (input) => deriveFieldsWithAgent(agent, input),
    authStatus: async (t) => readKeyAuth({ ...config, apiKeyEnv }, t),
    listModels: async () => MODELS.map((model) => ({ ...model })),
  };
}

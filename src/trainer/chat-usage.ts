import { isTokenCount, type TokenUsage } from "../shared/usage";

interface ChatCompletionUsage {
  prompt_tokens?: unknown;
  completion_tokens?: unknown;
  prompt_tokens_details?: { cached_tokens?: unknown } | null;
  /** OpenRouter's charge for the request in USD. */
  cost?: unknown;
}

/**
 * The usage of one chat completions reply, or undefined when the endpoint sent none. A cost
 * is kept only when the endpoint reported one as a number.
 */
export function chatUsage(value: unknown): TokenUsage | undefined {
  if (!value || typeof value !== "object") return undefined;
  const usage = value as ChatCompletionUsage;
  if (!isTokenCount(usage.prompt_tokens) || !isTokenCount(usage.completion_tokens)) return undefined;
  const cached = usage.prompt_tokens_details?.cached_tokens;
  return {
    inputTokens: usage.prompt_tokens,
    cachedInputTokens: isTokenCount(cached) ? cached : 0,
    outputTokens: usage.completion_tokens,
    ...(isTokenCount(usage.cost) ? { costUsd: usage.cost } : {}),
  };
}

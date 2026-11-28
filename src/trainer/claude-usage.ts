import type { ModelUsage, SDKResultMessage } from "@anthropic-ai/claude-agent-sdk";
import { addUsage, type TokenUsage } from "../shared/usage";

/**
 * The usage of one Claude query: the per-model totals (main loop, subagents and internal calls)
 * and the SDK's own cost estimate at list prices.
 */
export function claudeUsage(result: SDKResultMessage): TokenUsage {
  const tokens = Object.values(result.modelUsage ?? {}).map(modelTokens).reduce<TokenUsage | undefined>(addUsage, undefined);
  return { ...(tokens ?? { inputTokens: 0, cachedInputTokens: 0, outputTokens: 0 }), costUsd: result.total_cost_usd };
}

/** One model's tokens, with cache reads and writes counted as input. */
function modelTokens(usage: ModelUsage): TokenUsage {
  return {
    inputTokens: usage.inputTokens + usage.cacheReadInputTokens + usage.cacheCreationInputTokens,
    cachedInputTokens: usage.cacheReadInputTokens,
    outputTokens: usage.outputTokens,
  };
}

import type { TokenUsage as CursorTokenUsage } from "@cursor/sdk";
import type { TokenUsage } from "../shared/usage";

/**
 * The usage of one Cursor run, or undefined when the SDK reported none. The SDK lists cache
 * reads and writes beside `inputTokens`, as Anthropic does, so both are added to the input.
 * Cursor bills a subscription, so there is never a cost.
 */
export function cursorUsage(usage: CursorTokenUsage | undefined): TokenUsage | undefined {
  if (!usage) return undefined;
  return {
    inputTokens: usage.inputTokens + usage.cacheReadTokens + usage.cacheWriteTokens,
    cachedInputTokens: usage.cacheReadTokens,
    outputTokens: usage.outputTokens,
  };
}

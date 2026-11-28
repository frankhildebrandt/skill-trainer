import type { SDKResultMessage } from "@anthropic-ai/claude-agent-sdk";
import { describe, expect, it } from "vitest";
import { claudeUsage } from "./claude-usage";

const model = (fields: Record<string, number>) => ({ inputTokens: 0, outputTokens: 0, cacheReadInputTokens: 0, cacheCreationInputTokens: 0, ...fields });
const result = (fields: Record<string, unknown>) => ({ type: "result", subtype: "success", total_cost_usd: 0, modelUsage: {}, ...fields }) as unknown as SDKResultMessage;

describe("claudeUsage", () => {
  it("sums every model of the query, counts cache tokens as input and keeps the SDK cost", () => {
    const usage = claudeUsage(result({
      total_cost_usd: 0.42,
      modelUsage: {
        "claude-opus-5-5": model({ inputTokens: 100, outputTokens: 40, cacheReadInputTokens: 900, cacheCreationInputTokens: 50 }),
        "claude-haiku-5-5": model({ inputTokens: 10, outputTokens: 5 }),
      },
    }));
    expect(usage).toEqual({ inputTokens: 1060, cachedInputTokens: 900, outputTokens: 45, costUsd: 0.42 });
  });

  it("reports error results too, since their calls were billed", () => {
    const usage = claudeUsage(result({ subtype: "error_max_turns", total_cost_usd: 0.1, modelUsage: { m: model({ inputTokens: 5, outputTokens: 1 }) } }));
    expect(usage).toEqual({ inputTokens: 5, cachedInputTokens: 0, outputTokens: 1, costUsd: 0.1 });
  });
});

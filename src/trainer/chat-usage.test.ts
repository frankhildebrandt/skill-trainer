import { describe, expect, it } from "vitest";
import { chatUsage } from "./chat-usage";

describe("chatUsage", () => {
  it("reads prompt, cached and completion tokens", () => {
    expect(chatUsage({ prompt_tokens: 120, completion_tokens: 30, total_tokens: 150, prompt_tokens_details: { cached_tokens: 100 } }))
      .toEqual({ inputTokens: 120, cachedInputTokens: 100, outputTokens: 30 });
  });

  it("keeps a cost the endpoint reported, as OpenRouter does", () => {
    expect(chatUsage({ prompt_tokens: 10, completion_tokens: 2, cost: 0.0012 })).toEqual({ inputTokens: 10, cachedInputTokens: 0, outputTokens: 2, costUsd: 0.0012 });
  });

  it("ignores missing or malformed usage", () => {
    expect(chatUsage(undefined)).toBeUndefined();
    expect(chatUsage({ prompt_tokens: "10", completion_tokens: 2 })).toBeUndefined();
    expect(chatUsage({ prompt_tokens: 10, completion_tokens: 2, cost: "0.1" })).toEqual({ inputTokens: 10, cachedInputTokens: 0, outputTokens: 2 });
  });
});

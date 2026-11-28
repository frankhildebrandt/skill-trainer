import { describe, expect, it } from "vitest";
import { checkedKeyEnv } from "./provider-endpoint";

describe("API key variable names", () => {
  it("accepts key-like names including the provider defaults", () => {
    for (const name of ["OPENAI_API_KEY", "OPENROUTER_API_KEY", "MY_KEY", "GITHUB_TOKEN", "LLM_SECRET", "MODEL2_API_KEY"]) {
      expect(checkedKeyEnv(name)).toBe(name);
    }
    expect(checkedKeyEnv("  OPENAI_API_KEY  ")).toBe("OPENAI_API_KEY");
  });

  it("treats an empty name as no key", () => {
    expect(checkedKeyEnv(undefined)).toBeUndefined();
    expect(checkedKeyEnv("   ")).toBeUndefined();
  });

  it("refuses ordinary environment variables and malformed names", () => {
    for (const name of ["PATH", "HOME", "SHELL", "LOCAL_LLM", "KEY", "_KEY", "path", "my_api_key", "MY-KEY", "1_KEY", "KEY NAME", "MY_KEYS"]) {
      expect(() => checkedKeyEnv(name), name).toThrow();
    }
  });
});

import { describe, expect, it } from "vitest";
import { claudeEnv } from "./claude-env";

const base = { apiKey: "sk-ant-test", configDir: "/tmp/claude-config", clientApp: "skill-trainer/1.2.3" };

describe("claudeEnv", () => {
  it("keeps what tools need and adds only the API key and the isolation switches", () => {
    expect(claudeEnv({ ...base, source: { PATH: "/usr/bin", HOME: "/Users/me", LANG: "de_DE.UTF-8" } })).toEqual({
      PATH: "/usr/bin", HOME: "/Users/me", LANG: "de_DE.UTF-8",
      ANTHROPIC_API_KEY: "sk-ant-test",
      CLAUDE_CONFIG_DIR: "/tmp/claude-config",
      CLAUDE_AGENT_SDK_CLIENT_APP: "skill-trainer/1.2.3",
      CLAUDE_CODE_SUBPROCESS_ENV_SCRUB: "1",
      CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
    });
  });

  it("drops every other credential and every variable that could select a login, gateway or cloud provider", () => {
    const env = claudeEnv({ ...base, source: {
      PATH: "/usr/bin", OPENAI_API_KEY: "o", GITHUB_TOKEN: "g",
      ANTHROPIC_API_KEY: "outer", ANTHROPIC_AUTH_TOKEN: "t", ANTHROPIC_BASE_URL: "https://proxy", ANTHROPIC_PROFILE: "work",
      ANTHROPIC_FEDERATION_RULE_ID: "r", CLAUDE_CODE_OAUTH_TOKEN: "oauth", CLAUDE_CODE_USE_BEDROCK: "1",
      CLAUDE_CONFIG_DIR: "/Users/me/.claude", CLAUDECODE: "1",
    } });
    expect(env).toEqual(claudeEnv({ ...base, source: { PATH: "/usr/bin" } }));
  });

  it("drops variables without a value", () => {
    expect(claudeEnv({ ...base, source: { PATH: "/usr/bin", EMPTY: undefined } })).not.toHaveProperty("EMPTY");
  });
});

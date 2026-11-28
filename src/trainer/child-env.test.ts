import { describe, expect, it } from "vitest";
import { childEnv, markSecretEnv } from "./child-env";

describe("childEnv", () => {
  it("strips credentials but keeps the variables tools need", () => {
    const env = childEnv({
      PATH: "/usr/bin", HOME: "/home/me", LANG: "de_DE.UTF-8", TERM: "xterm", KEYBOARD: "de",
      OPENAI_API_KEY: "a", ANTHROPIC_AUTH_TOKEN: "b", CURSOR_API_KEY: "c", OPENROUTER_API_KEY: "d",
      GITHUB_TOKEN: "e", GH_TOKEN: "f", NPM_TOKEN: "g", AWS_SECRET: "h", DB_PASSWORD: "i",
      my_apikey: "j", SERVICE_CREDENTIALS: "k", BASIC_AUTH: "l", SIGNING_KEY: "m", MYSQL_PASSWD: "n",
    });
    expect(env).toEqual({ PATH: "/usr/bin", HOME: "/home/me", LANG: "de_DE.UTF-8", TERM: "xterm", KEYBOARD: "de" });
  });

  it("also strips provider key variables the harness has read", () => {
    markSecretEnv("LOCAL_LLM");
    expect(childEnv({ LOCAL_LLM: "secret", SHELL: "/bin/zsh" })).toEqual({ SHELL: "/bin/zsh" });
  });

  it("defaults to the current process environment", () => {
    expect(childEnv().PATH).toBe(process.env.PATH);
  });
});

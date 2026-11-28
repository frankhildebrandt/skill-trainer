import type { SDKMessage } from "@anthropic-ai/claude-agent-sdk";
import { describe, expect, it } from "vitest";
import { localizedMessage } from "../shared/localized-error";
import { translate } from "../shared/i18n";
import { apiKeyGuard } from "./claude-auth";

const init = (apiKeySource: string) => ({ type: "system", subtype: "init", apiKeySource }) as unknown as SDKMessage;
const assistant = { type: "assistant", message: { content: [] } } as unknown as SDKMessage;

function reason(run: () => void): string {
  try {
    run();
  } catch (error) {
    return localizedMessage(error, (key, values) => translate("en", key, values));
  }
  return "";
}

describe("apiKeyGuard", () => {
  it("lets the session continue when the API key from the environment is the credential", () => {
    const guard = apiKeyGuard();
    expect(() => guard.check(init("ANTHROPIC_API_KEY"))).not.toThrow();
    expect(() => guard.check(assistant)).not.toThrow();
  });

  it.each(["none", "/login managed key", "apiKeyHelper", "oauth"])("stops a session whose credential source is %s", (source) => {
    expect(reason(() => apiKeyGuard().check(init(source)))).toContain(`“${source}”`);
  });

  it("stops a session that produces model output before reporting its credential source", () => {
    expect(reason(() => apiKeyGuard().check(assistant))).toContain("only with an API key");
  });

  it("ignores startup messages before the init message", () => {
    expect(() => apiKeyGuard().check({ type: "system", subtype: "status" } as unknown as SDKMessage)).not.toThrow();
  });
});

import { describe, expect, it } from "vitest";
import { presetConnection } from "@shared/connection";
import { translate } from "@shared/i18n";
import { connectionLabel, providerName } from "./connection-label";

const t = (key: Parameters<typeof translate>[1]) => translate("de", key);

describe("connectionLabel", () => {
  it("is the name alone while it is the product name", () => {
    expect(connectionLabel(presetConnection("ollama"), t)).toBe("Ollama");
  });

  it("adds the provider to a name the user chose", () => {
    expect(connectionLabel({ ...presetConnection("anthropic"), name: "Arbeit" }, t)).toBe("Arbeit · Anthropic Claude");
  });
});

describe("providerName", () => {
  it("localizes generic providers", () => {
    expect(providerName("compatible", t)).toBe("OpenAI-kompatibel");
    expect(providerName("cursor", t)).toBe("Cursor");
  });
});

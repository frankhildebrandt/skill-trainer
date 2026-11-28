import { describe, expect, it } from "vitest";
import { DEFAULT_TAB } from "@shared/settings";
import { connectionUsers } from "./connection-usage";

const tab = (target: string, optimizer: string) => ({
  ...DEFAULT_TAB,
  target: { connectionId: target, model: "m" },
  optimizer: { connectionId: optimizer, model: "m" },
});

describe("connectionUsers", () => {
  it("lists the tabs and roles that use a connection, in tab order", () => {
    const tabs = [
      { id: "a", label: "Training 1", form: tab("ollama", "anthropic") },
      { id: "b", label: "Training 2", form: tab("cursor", "cursor") },
      { id: "c", label: "Training 3", form: tab("ollama", "ollama") },
    ];
    expect(connectionUsers(tabs, "ollama")).toEqual([
      { id: "a", label: "Training 1", roles: ["target"] },
      { id: "c", label: "Training 3", roles: ["target", "optimizer"] },
    ]);
  });

  it("is empty for a connection no tab uses", () => {
    expect(connectionUsers([{ id: "a", label: "Training 1", form: tab("cursor", "cursor") }], "ollama")).toEqual([]);
  });
});

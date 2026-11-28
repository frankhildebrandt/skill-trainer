import { beforeEach, describe, expect, it, vi } from "vitest";
import { rendererEntry } from "./app-origin";

const openExternal = vi.hoisted(() => vi.fn());
vi.mock("electron", () => ({ shell: { openExternal } }));
import { guardContents } from "./window-guard";

type Listener = (event: { preventDefault: () => void }, url: string) => void;

function fakeContents() {
  const listeners = new Map<string, Listener>();
  let openHandler: (details: { url: string }) => { action: string } = () => ({ action: "allow" });
  const contents = {
    on: (name: string, listener: Listener) => listeners.set(name, listener),
    setWindowOpenHandler: (handler: typeof openHandler) => { openHandler = handler; },
  };
  guardContents(contents as never);
  return {
    navigate(name: "will-navigate" | "will-redirect", url: string): boolean {
      const event = { preventDefault: vi.fn() };
      listeners.get(name)!(event, url);
      return event.preventDefault.mock.calls.length === 0;
    },
    open: (url: string) => openHandler({ url }),
  };
}

beforeEach(() => { openExternal.mockReset(); });

describe("guardContents", () => {
  it("keeps navigation and redirects on the app renderer", () => {
    const contents = fakeContents();
    for (const name of ["will-navigate", "will-redirect"] as const) {
      expect(contents.navigate(name, `${rendererEntry().href}?picker=runs`)).toBe(true);
      expect(contents.navigate(name, "https://evil.example/")).toBe(false);
      expect(contents.navigate(name, "file:///etc/passwd")).toBe(false);
    }
  });

  it("never opens windows and hands only https links to the browser", () => {
    const contents = fakeContents();
    expect(contents.open("https://cursor.com/")).toEqual({ action: "deny" });
    expect(openExternal).toHaveBeenCalledWith("https://cursor.com/");
    for (const url of ["file:///Applications/Calculator.app", "http://example.com/", rendererEntry().href]) {
      expect(contents.open(url)).toEqual({ action: "deny" });
    }
    expect(openExternal).toHaveBeenCalledTimes(1);
  });
});

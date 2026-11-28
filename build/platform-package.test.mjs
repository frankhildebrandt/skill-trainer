import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import assertPlatformPackage, { archName, missingPlatformPackages } from "./platform-package.mjs";

const roots = [];

afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true })));
});

describe("archName", () => {
  it("names electron-builder's numeric Arch values", () => {
    expect([0, 1, 2, 3, 4].map(archName)).toEqual(["ia32", "x64", "armv7l", "arm64", "universal"]);
  });
});

describe("missingPlatformPackages", () => {
  it("accepts a project that has the Cursor and Claude binaries for the target", async () => {
    const root = await projectWith("@cursor/sdk-darwin-arm64", "@anthropic-ai/claude-agent-sdk-darwin-arm64");
    expect(missingPlatformPackages(root, "darwin", "arm64")).toEqual([]);
  });

  it("names every package a cross-arch build would lack", async () => {
    const root = await projectWith("@cursor/sdk-darwin-arm64", "@anthropic-ai/claude-agent-sdk-darwin-arm64");
    expect(missingPlatformPackages(root, "darwin", "x64")).toEqual(["@cursor/sdk-darwin-x64", "@anthropic-ai/claude-agent-sdk-darwin-x64"]);
  });

  it("names the Claude binary when only the Cursor one is installed", async () => {
    const root = await projectWith("@cursor/sdk-linux-x64");
    expect(missingPlatformPackages(root, "linux", "x64")).toEqual(["@anthropic-ai/claude-agent-sdk-linux-x64"]);
  });
});

describe("assertPlatformPackage", () => {
  it("stops packaging when the target's SDK binaries are missing", async () => {
    const root = await projectWith("@cursor/sdk-linux-x64", "@anthropic-ai/claude-agent-sdk-linux-x64");
    const context = { electronPlatformName: "win32", arch: 1, packager: { projectDir: root } };
    await expect(assertPlatformPackage(context)).rejects.toThrow("@cursor/sdk-win32-x64, @anthropic-ai/claude-agent-sdk-win32-x64");
  });

  it("lets packaging continue when they are installed", async () => {
    const root = await projectWith("@cursor/sdk-linux-x64", "@anthropic-ai/claude-agent-sdk-linux-x64");
    const context = { electronPlatformName: "linux", arch: 1, packager: { projectDir: root } };
    await expect(assertPlatformPackage(context)).resolves.toBeUndefined();
  });
});

/** A throwaway project directory with the given installed packages. */
async function projectWith(...names) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "platform-package-"));
  roots.push(root);
  for (const name of names) {
    await fs.mkdir(path.join(root, "node_modules", name), { recursive: true });
    await fs.writeFile(path.join(root, "node_modules", name, "package.json"), JSON.stringify({ name }));
  }
  return root;
}

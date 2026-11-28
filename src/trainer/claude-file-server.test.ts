import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { rootedFs } from "./rooted-fs";

vi.mock("@anthropic-ai/claude-agent-sdk", () => ({
  createSdkMcpServer: (options: unknown) => ({ type: "sdk", ...(options as object) }),
  tool: (name: string, description: string, inputSchema: unknown, handler: unknown) => ({ name, description, inputSchema, handler }),
}));

import { claudeFileServer, FILE_SERVER } from "./claude-file-server";

type Tool = { name: string; inputSchema: Record<string, { safeParse: (value: unknown) => { success: boolean } }>; handler: (args: unknown) => Promise<{ content: Array<{ text: string }>; isError?: boolean }> };

let root: string;
beforeEach(async () => { root = await fs.mkdtemp(path.join(os.tmpdir(), "claude-files-")); });
afterEach(async () => { await fs.rm(root, { recursive: true, force: true }); });

function serverTools(readOnly: boolean): Record<string, Tool> {
  const server = claudeFileServer(rootedFs(root), readOnly, root) as unknown as { name: string; tools: Tool[] };
  expect(server.name).toBe(FILE_SERVER);
  return Object.fromEntries(server.tools.map((tool) => [tool.name, tool]));
}

describe("claudeFileServer", () => {
  it("serves the confined file tools with string parameters", async () => {
    const tools = serverTools(false);
    expect(Object.keys(tools)).toEqual(["read_file", "list_files", "search_files", "write_file", "delete_file"]);
    expect(tools.read_file.inputSchema.path.safeParse(42).success).toBe(false);
    expect(tools.list_files.inputSchema.path.safeParse(undefined).success).toBe(true);
    expect(await tools.write_file.handler({ path: "src/a.ts", content: "export {};" })).toEqual({ content: [{ type: "text", text: "File written." }] });
    expect((await tools.read_file.handler({ path: "src/a.ts" })).content[0].text).toBe("export {};");
  });

  it("rejects escapes from the workspace as tool errors", async () => {
    const outside = await fs.mkdtemp(path.join(os.tmpdir(), "claude-outside-"));
    await fs.symlink(outside, path.join(root, "link"));
    const tools = serverTools(false);
    for (const target of ["../escape.txt", "link/escape.txt", ".git/config"]) {
      expect(await tools.write_file.handler({ path: target, content: "x" }), target).toMatchObject({ isError: true });
    }
    expect(await fs.readdir(outside)).toEqual([]);
    await fs.rm(outside, { recursive: true, force: true });
  });

  it("offers only reading tools when read-only", () => {
    expect(Object.keys(serverTools(true))).toEqual(["read_file", "list_files", "search_files"]);
  });
});

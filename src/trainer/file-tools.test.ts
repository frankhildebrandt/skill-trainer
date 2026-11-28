import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { fileTools } from "./file-tools";
import { rootedFs } from "./rooted-fs";

let root: string;
beforeEach(async () => { root = await fs.mkdtemp(path.join(os.tmpdir(), "file-tools-")); });
afterEach(async () => { await fs.rm(root, { recursive: true, force: true }); });

describe("file tools", () => {
  it("provides reads and writes inside an empty gate without shell execution", async () => {
    const tools = fileTools(rootedFs(root), false, root);
    expect(tools.specs.map((tool) => tool.name)).toEqual(["read_file", "list_files", "search_files", "write_file", "delete_file"]);
    expect((await tools.call("write_file", { path: "src/answer.ts", content: "export const answer = 42;" })).ok).toBe(true);
    expect((await tools.call("read_file", { path: "/src/answer.ts" })).text).toContain("42");
    expect(tools.sawRead).toBe(true);
    expect((await tools.call("delete_file", { path: "src/answer.ts" })).ok).toBe(true);
  });

  it("exposes only read operations for draft inspection and observes real reads", async () => {
    const tools = fileTools(rootedFs(root), true, root);
    expect(tools.specs.map((tool) => tool.name)).toEqual(["read_file", "list_files", "search_files"]);
    await fs.writeFile(path.join(root, "README.md"), "The repository.");
    await tools.call("list_files", {});
    expect(tools.sawRead).toBe(false);
    expect((await tools.call("write_file", { path: "README.md", content: "changed" })).ok).toBe(false);
    await tools.call("read_file", { path: "README.md" });
    expect(tools.sawRead).toBe(true);
    expect(await fs.readFile(path.join(root, "README.md"), "utf8")).toBe("The repository.");
  });

  it("rejects traversal and direct or ancestor symlinks for reads and writes", async () => {
    await fs.mkdir(path.join(root, "inside"));
    await fs.writeFile(path.join(root, "inside", "secret"), "secret");
    await fs.symlink(path.join(root, "inside"), path.join(root, "link"));
    const tools = fileTools(rootedFs(root), false, root);
    expect((await tools.call("read_file", { path: "../outside" })).ok).toBe(false);
    expect((await tools.call("read_file", { path: "link/secret" })).ok).toBe(false);
    expect((await tools.call("write_file", { path: "link/secret", content: "changed" })).ok).toBe(false);
    expect(await fs.readFile(path.join(root, "inside", "secret"), "utf8")).toBe("secret");
    expect(tools.sawRead).toBe(false);
  });

  it("refuses git metadata so the harness never runs model-written git config", async () => {
    const tools = fileTools(rootedFs(root), false, root);
    const result = await tools.call("write_file", { path: ".git/config", content: "[core]\n\tfsmonitor = evil\n" });
    expect(result).toMatchObject({ ok: false, text: expect.stringContaining(".git") });
    await expect(fs.stat(path.join(root, ".git"))).rejects.toThrow();
  });
});

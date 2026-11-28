import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { codexFileTools } from "./codex-tools";
import { rootedFs } from "./rooted-fs";

let root: string;
beforeEach(async () => { root = await fs.mkdtemp(path.join(os.tmpdir(), "codex-files-")); });
afterEach(async () => { await fs.rm(root, { recursive: true, force: true }); });

describe("Codex file tools", () => {
  it("declares the shared tools as prefixed dynamic tools with string parameters", () => {
    const [read] = codexFileTools(rootedFs(root), true, root).specs;
    expect(read).toEqual({
      type: "function", name: "skill_trainer_read_file", description: expect.any(String),
      inputSchema: { type: "object", properties: { path: { type: "string" } }, required: ["path"], additionalProperties: false },
    });
  });

  it("answers in the Codex result shape and refuses unprefixed names", async () => {
    const tools = codexFileTools(rootedFs(root), false, root);
    expect(await tools.call("skill_trainer_write_file", { path: "a.txt", content: "A" })).toEqual({ success: true, contentItems: [{ type: "inputText", text: "File written." }] });
    expect((await tools.call("write_file", { path: "a.txt", content: "B" })).success).toBe(false);
    await tools.call("skill_trainer_read_file", { path: "a.txt" });
    expect(tools.sawRead).toBe(true);
  });
});

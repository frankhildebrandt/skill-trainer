import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { readProjectInstructions } from "./project-instructions";

let root: string;
beforeEach(async () => { root = await fs.mkdtemp(path.join(os.tmpdir(), "instructions-")); });
afterEach(async () => { await fs.rm(root, { recursive: true, force: true }); });

describe("readProjectInstructions", () => {
  it("prefixes the named instruction file", async () => {
    await fs.writeFile(path.join(root, "CLAUDE.md"), "Use pnpm.");
    expect(await readProjectInstructions(root, "CLAUDE.md")).toBe("Project instructions (CLAUDE.md):\nUse pnpm.\n\n");
  });

  it("gives nothing for a missing file or a symlink", async () => {
    await fs.writeFile(path.join(root, "real.md"), "secret");
    await fs.symlink(path.join(root, "real.md"), path.join(root, "AGENTS.md"));
    expect(await readProjectInstructions(root, "AGENTS.md")).toBe("");
    expect(await readProjectInstructions(root, "CLAUDE.md")).toBe("");
  });
});

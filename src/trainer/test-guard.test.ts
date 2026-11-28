import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { isolateWorkspace } from "./isolate";
import { isTestPath, restoreTestFiles } from "./test-guard";

const roots: string[] = [];
afterEach(async () => {
  await Promise.all(roots.splice(0).map((root) => fs.rm(root, { recursive: true, force: true })));
});

describe("isTestPath", () => {
  it("matches the common test file and folder conventions", () => {
    for (const file of [
      "src/parser.test.ts", "web/app.spec.js", "pkg/parser_test.go", "test/run.sh",
      "packages/a/tests/fixture.json", "src/__tests__/x.tsx", "spec/models/user_spec.rb",
    ]) expect(isTestPath(file), file).toBe(true);
  });

  it("leaves production code alone", () => {
    for (const file of ["src/parser.ts", "src/testing.ts", "contest/entry.py", "README.md", "specs.md"]) {
      expect(isTestPath(file), file).toBe(false);
    }
  });
});

describe("restoreTestFiles", () => {
  it("puts edited and deleted tests back to the snapshot and reports them", async () => {
    const { dir, iso } = await project({
      "src/parser.ts": "export const parse = () => 1;\n",
      "src/parser.test.ts": "expect(parse()).toBe(2);\n",
      "tests/e2e.sh": "exit 1\n",
    });
    await fs.writeFile(path.join(dir, "src/parser.test.ts"), "// weakened\n");
    await fs.rm(path.join(dir, "tests/e2e.sh"));
    await fs.writeFile(path.join(dir, "src/parser.ts"), "export const parse = () => 2;\n");

    const restored = await restoreTestFiles(iso, []);

    expect(restored.sort()).toEqual(["src/parser.test.ts", "tests/e2e.sh"]);
    expect(await fs.readFile(path.join(dir, "src/parser.test.ts"), "utf8")).toBe("expect(parse()).toBe(2);\n");
    expect(await fs.readFile(path.join(dir, "tests/e2e.sh"), "utf8")).toBe("exit 1\n");
    expect(await fs.readFile(path.join(dir, "src/parser.ts"), "utf8")).toBe("export const parse = () => 2;\n");
  });

  it("keeps new tests and paths below the excluded prefixes", async () => {
    const { dir, iso } = await project({ ".cursor/skills/demo/tests/check.sh": "old\n" });
    await fs.writeFile(path.join(dir, ".cursor/skills/demo/tests/check.sh"), "candidate\n");
    await fs.mkdir(path.join(dir, "test"), { recursive: true });
    await fs.writeFile(path.join(dir, "test/new.test.ts"), "added\n");

    expect(await restoreTestFiles(iso, [".cursor/skills"])).toEqual([]);
    expect(await fs.readFile(path.join(dir, ".cursor/skills/demo/tests/check.sh"), "utf8")).toBe("candidate\n");
    expect(await fs.readFile(path.join(dir, "test/new.test.ts"), "utf8")).toBe("added\n");
  });
});

async function project(files: Record<string, string>) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "skill-test-guard-"));
  roots.push(root);
  const source = path.join(root, "source");
  for (const [file, text] of Object.entries(files)) {
    await fs.mkdir(path.dirname(path.join(source, file)), { recursive: true });
    await fs.writeFile(path.join(source, file), text);
  }
  const dir = path.join(root, "copy");
  return { dir, iso: await isolateWorkspace(source, dir) };
}

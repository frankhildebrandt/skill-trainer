import fs from "node:fs/promises";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { manifestJsonSchema } from "../../shared/manifest/json-schema";

const PUBLISHED = path.resolve("docs/public/schema/project.schema.json");

describe("published JSON Schema", () => {
  it("matches the manifest schema; run `npm run schema` after changing the format", async () => {
    const generated = `${JSON.stringify(manifestJsonSchema(), null, 2)}\n`;
    if (process.env.UPDATE_SCHEMA) {
      await fs.mkdir(path.dirname(PUBLISHED), { recursive: true });
      await fs.writeFile(PUBLISHED, generated);
    }
    expect(await fs.readFile(PUBLISHED, "utf8")).toBe(generated);
  });

  it("describes the top-level sections", () => {
    const schema = manifestJsonSchema() as { properties: Record<string, unknown>; required: string[] };
    expect(Object.keys(schema.properties)).toEqual(["version", "sources", "defaults", "skills"]);
    expect(schema.required).toEqual(["version"]);
  });
});

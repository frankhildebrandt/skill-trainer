import type { ExecuteRequest } from "./attempt";
import { fileTools } from "./file-tools";

type FileSystem = NonNullable<ExecuteRequest["fs"]>;
type ToolResult = { contentItems: Array<{ type: "inputText"; text: string }>; success: boolean };

const PREFIX = "skill_trainer_";

/** The shared file tools as Codex dynamic tools; no command or native environment is needed. */
export function codexFileTools(fileSystem: FileSystem, readOnly: boolean, rootDir: string) {
  const tools = fileTools(fileSystem, readOnly, rootDir);
  return {
    get sawRead() { return tools.sawRead; },
    specs: tools.specs.map((spec) => ({
      type: "function", name: `${PREFIX}${spec.name}`, description: spec.description,
      inputSchema: {
        type: "object", required: spec.required, additionalProperties: false,
        properties: Object.fromEntries(spec.parameters.map((name) => [name, { type: "string" }])),
      },
    })),
    async call(name: string, args: unknown): Promise<ToolResult> {
      const result = name.startsWith(PREFIX)
        ? await tools.call(name.slice(PREFIX.length), args)
        : { ok: false, text: `Unsupported file tool: ${name}` };
      return { contentItems: [{ type: "inputText", text: result.text }], success: result.ok };
    },
  };
}

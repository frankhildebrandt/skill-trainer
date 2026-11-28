import fs from "node:fs/promises";
import type { ExecuteRequest } from "./attempt";
import { resolveWorkspacePath } from "./workspace-path";

type FileSystem = NonNullable<ExecuteRequest["fs"]>;

/** One file tool as a provider adapter declares it; every parameter is a string. */
export interface FileToolSpec {
  name: string;
  description: string;
  parameters: string[];
  required: string[];
}

/** The text a tool call returns to the model, and whether it succeeded. */
export interface FileToolResult {
  ok: boolean;
  text: string;
}

/** Host-validated file tools for runs without a shell; adapters translate them per provider. */
export interface FileTools {
  /** True once a call has actually read repository content. */
  readonly sawRead: boolean;
  specs: FileToolSpec[];
  call(name: string, args: unknown): Promise<FileToolResult>;
}

interface Operation {
  description: string;
  parameters: string[];
  required: string[];
  run: (args: Record<string, unknown>) => Promise<unknown>;
}

/**
 * Read, list and search tools (plus write and delete unless `readOnly`) on a rooted file system.
 * Every path is checked against `rootDir` before the operation runs; failures become results.
 */
export function fileTools(fileSystem: FileSystem, readOnly: boolean, rootDir: string): FileTools {
  let read = false;
  const operations: Record<string, Operation> = {
    read_file: {
      description: "Read a UTF-8 file inside the supplied repository. Paths are relative to its root.",
      parameters: ["path"], required: ["path"],
      async run(args) {
        const content = await fileSystem.read(string(args, "path"));
        if (typeof content !== "string") throw new Error("This file contains binary data.");
        read = true;
        return content;
      },
    },
    list_files: {
      description: "List files inside the supplied repository, optionally below a relative path.",
      parameters: ["path"], required: [],
      async run(args) {
        const rows: unknown[] = [];
        for await (const row of fileSystem.list(optionalString(args, "path"), { excludes: [".git", "node_modules", ".venv", "venv"], limit: 300 })) rows.push(row);
        return rows;
      },
    },
    search_files: {
      description: "Search repository text files with a regular expression, optionally below a relative path.",
      parameters: ["pattern", "path"], required: ["pattern"],
      async run(args) {
        const rows: unknown[] = [];
        for await (const row of fileSystem.grep({ pattern: string(args, "pattern"), path: optionalString(args, "path"), maxResults: 100 })) rows.push(row);
        if (rows.length > 0) read = true;
        return rows;
      },
    },
    ...(readOnly ? {} : writeOperations(fileSystem)),
  };
  return {
    get sawRead() { return read; },
    specs: Object.entries(operations).map(([name, { description, parameters, required }]) => ({ name, description, parameters, required })),
    async call(name, args) {
      try {
        const operation = Object.hasOwn(operations, name) ? operations[name] : undefined;
        if (!operation) throw new Error(`Unsupported file tool: ${name}`);
        if (!args || typeof args !== "object" || Array.isArray(args)) throw new Error("File tool arguments must be an object.");
        const input = args as Record<string, unknown>;
        await resolveWorkspacePath(await fs.realpath(rootDir), optionalString(input, "path") ?? "/");
        const output = await operation.run(input);
        return { ok: true, text: typeof output === "string" ? output : JSON.stringify(output) };
      } catch (error) {
        return { ok: false, text: error instanceof Error ? error.message : String(error) };
      }
    },
  };
}

/** The tools that change the repository. */
function writeOperations(fileSystem: FileSystem): Record<string, Operation> {
  return {
    write_file: {
      description: "Write or replace a UTF-8 file inside the supplied repository, creating parent directories.",
      parameters: ["path", "content"], required: ["path", "content"],
      async run(args) { await fileSystem.write(string(args, "path"), string(args, "content")); return "File written."; },
    },
    delete_file: {
      description: "Delete one file inside the supplied repository.",
      parameters: ["path"], required: ["path"],
      async run(args) { await fileSystem.delete(string(args, "path")); return "File deleted."; },
    },
  };
}

function string(args: Record<string, unknown>, key: string): string {
  const value = args[key];
  if (typeof value !== "string") throw new Error(`${key} must be a string.`);
  return value;
}

function optionalString(args: Record<string, unknown>, key: string): string | undefined {
  return args[key] === undefined ? undefined : string(args, key);
}

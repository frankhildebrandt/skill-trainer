import { createSdkMcpServer, tool, type McpSdkServerConfigWithInstance } from "@anthropic-ai/claude-agent-sdk";
import { z } from "zod";
import type { ExecuteRequest } from "./attempt";
import { fileTools, type FileToolSpec } from "./file-tools";

type FileSystem = NonNullable<ExecuteRequest["fs"]>;

/** Name of the in-process MCP server; its tools appear to the model as `mcp__skill_trainer__*`. */
export const FILE_SERVER = "skill_trainer";

/**
 * The shared confined file tools as an in-process MCP server, for runs that must not get a
 * shell or the built-in file tools. Every call goes through the rooted file system.
 */
export function claudeFileServer(fileSystem: FileSystem, readOnly: boolean, rootDir: string): McpSdkServerConfigWithInstance {
  const tools = fileTools(fileSystem, readOnly, rootDir);
  return createSdkMcpServer({
    name: FILE_SERVER,
    version: "1.0.0",
    tools: tools.specs.map((spec) => tool(spec.name, spec.description, inputShape(spec), async (args) => {
      const result = await tools.call(spec.name, args);
      return { content: [{ type: "text", text: result.text }], ...(result.ok ? {} : { isError: true }) };
    })),
  });
}

/** The zod shape of a tool whose parameters are all strings. */
function inputShape(spec: FileToolSpec): Record<string, z.ZodString | z.ZodOptional<z.ZodString>> {
  return Object.fromEntries(spec.parameters.map((name) => [name, spec.required.includes(name) ? z.string() : z.string().optional()]));
}

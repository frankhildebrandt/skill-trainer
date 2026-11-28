import { childEnv } from "./child-env";

const CLAUDE_SETTING = /^(ANTHROPIC_|CLAUDE)/;

interface ClaudeEnvInput {
  apiKey: string;
  /** Fresh, empty Claude configuration folder for this run. */
  configDir: string;
  /** App identifier for the SDK's User-Agent, such as `skill-trainer/0.1.0`. */
  clientApp: string;
  source?: NodeJS.ProcessEnv;
}

/**
 * The complete environment of the Claude Code process; the SDK uses it instead of `process.env`.
 * It holds no credential but the API key and no variable that could select a claude.ai login,
 * a bearer token, a gateway or a cloud provider. The empty config folder has no stored login,
 * Bash commands and hooks run with credentials scrubbed, and nonessential traffic is off.
 */
export function claudeEnv({ apiKey, configDir, clientApp, source = process.env }: ClaudeEnvInput): Record<string, string> {
  const inherited = Object.entries(childEnv(source))
    .filter((entry): entry is [string, string] => entry[1] !== undefined && !CLAUDE_SETTING.test(entry[0]));
  return {
    ...Object.fromEntries(inherited),
    ANTHROPIC_API_KEY: apiKey,
    CLAUDE_CONFIG_DIR: configDir,
    CLAUDE_AGENT_SDK_CLIENT_APP: clientApp,
    CLAUDE_CODE_SUBPROCESS_ENV_SCRUB: "1",
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: "1",
  };
}

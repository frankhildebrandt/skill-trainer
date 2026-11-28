const SECRET_NAME = /(^|_)(API_?KEY|KEY|TOKEN|SECRET|PASSWORD|PASSWD|CREDENTIALS?|AUTH)$/i;

const KNOWN_SECRETS = new Set([
  "OPENAI_API_KEY",
  "ANTHROPIC_API_KEY",
  "ANTHROPIC_AUTH_TOKEN",
  "CURSOR_API_KEY",
  "OPENROUTER_API_KEY",
  "GITHUB_TOKEN",
  "GH_TOKEN",
  "NPM_TOKEN",
]);

const markedSecrets = new Set<string>();

/** Records an environment variable the harness reads as a credential, so children never inherit it. */
export function markSecretEnv(name: string): void {
  markedSecrets.add(name);
}

/** True when a variable name looks like or is known to be a credential. */
export function isSecretEnv(name: string): boolean {
  return KNOWN_SECRETS.has(name) || markedSecrets.has(name) || SECRET_NAME.test(name);
}

/**
 * Derives the environment for model-controlled processes (check commands, agent shell commands)
 * and harness git calls: everything from `source` except credentials.
 */
export function childEnv(source: NodeJS.ProcessEnv = process.env): NodeJS.ProcessEnv {
  return Object.fromEntries(Object.entries(source).filter(([name]) => !isSecretEnv(name)));
}

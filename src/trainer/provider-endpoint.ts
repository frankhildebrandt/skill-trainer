import { LocalizedError } from "../shared/localized-error";

const KEY_ENV_NAME = /^[A-Z_][A-Z0-9_]*$/;
const LOOPBACK_HOSTS = new Set(["localhost", "127.0.0.1", "[::1]"]);

/**
 * Parses a provider base URL from settings. Credentials, query and fragment are refused, and plain
 * HTTP is allowed only for loopback hosts so keys and prompts never travel unencrypted.
 */
export function checkedBaseUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw.trim().replace(/\/+$/, "") + "/");
  } catch {
    throw new LocalizedError("provider.invalidUrl");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.search || url.hash) {
    throw new LocalizedError("provider.invalidUrl");
  }
  if (url.protocol === "http:" && !LOOPBACK_HOSTS.has(url.hostname)) throw new LocalizedError("provider.insecureUrl");
  return url;
}

/** Returns the trimmed key variable name, or undefined when none is set; malformed names are refused. */
export function checkedKeyEnv(raw: string | undefined): string | undefined {
  const name = raw?.trim();
  if (!name) return undefined;
  if (!KEY_ENV_NAME.test(name)) throw new LocalizedError("provider.invalidKeyEnv", { name });
  return name;
}

import type { DocsLink } from "./docs-links";
import type { TranslationKey } from "./i18n";

/**
 * How a provider is authenticated. `signIn`: an account login with a sign-in button; the
 * renderer loads its catalog once at start. `apiKeyEnv`: a key read from the environment
 * variable named in the settings; the catalog depends on the entered endpoint.
 */
export type ProviderAuth = "signIn" | "apiKeyEnv";

/**
 * How a provider charges for runs. `subscription`: the account's plan. `perToken`: an API
 * account billed per token. `local`: a server on this machine, no provider costs.
 * `endpoint`: depends on the configured endpoint.
 */
export type ProviderBilling = "subscription" | "perToken" | "local" | "endpoint";

/** Providers of one vendor that the select shows as a single entry with a sign-in choice. */
export type ProviderFamily = "openai";

/** What the settings panel needs to know about a provider; safe to import in the renderer. */
export interface ProviderDescriptor {
  /** Product name shown in the provider select and the auth pill. */
  label: string;
  /** Localized name that replaces `label` in the select, for generic entries. */
  labelKey?: TranslationKey;
  auth: ProviderAuth;
  billing: ProviderBilling;
  /** Whether the user enters the API base URL. */
  needsBaseUrl: boolean;
  /** Preset base URL; empty when the provider has none. */
  baseUrl: string;
  /** Preset name of the API key variable; empty when no key is needed by default. */
  apiKeyEnv: string;
  /** Setup note shown under the provider select. */
  setupHintKey?: TranslationKey;
  /** Documentation linked from the setup note. */
  setupDocs?: DocsLink;
  /** Model that is always offered, even when the catalog cannot be loaded. */
  defaultModel?: { id: string; label: string };
  /** Vendor entry this provider is listed under, with `choiceKey` naming its sign-in option. */
  family?: ProviderFamily;
  choiceKey?: TranslationKey;
}

/** Documentation of how each provider bills, linked from the billing notes. */
export const BILLING_DOCS: DocsLink = { page: "anbieter-und-abrechnung", anchor: "abo-oder-pro-token" };

/** Cursor model that is always offered, even when the catalog cannot be loaded. */
export const CURSOR_DEFAULT_MODEL = { id: "composer-2.5", label: "Composer 2.5" } as const;

/** Claude model that is always offered; the Anthropic catalog is a short static list. */
export const CLAUDE_DEFAULT_MODEL = { id: "claude-opus-5-5", label: "Claude Opus 5.5" } as const;

const ENDPOINT = { auth: "apiKeyEnv", needsBaseUrl: true } as const;
const LOCAL = { ...ENDPOINT, billing: "local", apiKeyEnv: "" } as const;

export const PROVIDERS = {
  cursor: { label: "Cursor", auth: "signIn", billing: "subscription", needsBaseUrl: false, baseUrl: "", apiKeyEnv: "", defaultModel: CURSOR_DEFAULT_MODEL },
  codex: {
    label: "Codex App Server", auth: "signIn", billing: "subscription", needsBaseUrl: false, baseUrl: "", apiKeyEnv: "", setupHintKey: "form.codexSetup",
    family: "openai", choiceKey: "provider.openaiChatGpt",
  },
  openai: {
    label: "OpenAI", ...ENDPOINT, billing: "perToken", baseUrl: "https://api.openai.com/v1", apiKeyEnv: "OPENAI_API_KEY",
    family: "openai", choiceKey: "provider.openaiApiKey",
  },
  anthropic: {
    label: "Anthropic Claude", auth: "apiKeyEnv", billing: "perToken", needsBaseUrl: false, baseUrl: "", apiKeyEnv: "ANTHROPIC_API_KEY",
    setupHintKey: "form.anthropicSetup", setupDocs: { page: "anbieter-und-abrechnung", anchor: "warum-kein-claude-abo" },
    defaultModel: CLAUDE_DEFAULT_MODEL,
  },
  openrouter: { label: "OpenRouter", ...ENDPOINT, billing: "perToken", baseUrl: "https://openrouter.ai/api/v1", apiKeyEnv: "OPENROUTER_API_KEY" },
  ollama: { label: "Ollama", ...LOCAL, baseUrl: "http://localhost:11434/v1" },
  mlx: { label: "MLX", ...LOCAL, baseUrl: "http://localhost:8080/v1" },
  lmstudio: { label: "LM Studio", ...LOCAL, baseUrl: "http://localhost:1234/v1" },
  compatible: { label: "OpenAI-compatible", labelKey: "provider.custom", ...ENDPOINT, billing: "endpoint", baseUrl: "http://localhost:8000/v1", apiKeyEnv: "" },
} as const satisfies Record<string, ProviderDescriptor>;

export type ProviderKind = keyof typeof PROVIDERS;

/** Providers that sign in with an account; their catalogs are shared by all training tabs. */
export type SignInProviderKind = { [K in ProviderKind]: (typeof PROVIDERS)[K]["auth"] extends "signIn" ? K : never }[ProviderKind];

export const PROVIDER_KINDS = Object.keys(PROVIDERS) as ProviderKind[];

export const SIGN_IN_PROVIDERS = PROVIDER_KINDS.filter(isSignInProvider);

export interface ProviderConfig {
  kind: ProviderKind;
  baseUrl?: string;
  /** Name only. The secret is read in the main process and never saved in sessions. */
  apiKeyEnv?: string;
}

/** The descriptor of a provider kind, typed as the general shape. */
export function describeProvider(kind: ProviderKind): ProviderDescriptor {
  return PROVIDERS[kind];
}

/** True for providers that authenticate with an account sign-in instead of an API key. */
export function isSignInProvider(kind: ProviderKind): kind is SignInProviderKind {
  return PROVIDERS[kind].auth === "signIn";
}

/** True for a kind listed in PROVIDERS. */
export function isProviderKind(value: unknown): value is ProviderKind {
  return typeof value === "string" && Object.hasOwn(PROVIDERS, value);
}

/** True when a saved or IPC provider value is absent (Cursor) or names a known provider kind. */
export function isKnownProvider(value: unknown): boolean {
  if (value === undefined) return true;
  const kind = typeof value === "string" ? value : value && typeof value === "object" ? (value as Record<string, unknown>).kind : undefined;
  return isProviderKind(kind);
}

/** Restores endpoint configurations and the original Cursor/Codex string settings. */
export function restoreProvider(raw: unknown): ProviderConfig {
  const value = typeof raw === "string" ? { kind: raw } : raw && typeof raw === "object" ? raw as Record<string, unknown> : {};
  const kind = isProviderKind(value.kind) ? value.kind : "cursor";
  return {
    kind,
    baseUrl: typeof value.baseUrl === "string" ? value.baseUrl : PROVIDERS[kind].baseUrl,
    apiKeyEnv: typeof value.apiKeyEnv === "string" ? value.apiKeyEnv : PROVIDERS[kind].apiKeyEnv,
  };
}

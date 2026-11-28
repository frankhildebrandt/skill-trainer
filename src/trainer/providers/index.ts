import { restoreProvider, type ProviderConfig, type ProviderKind } from "../../shared/provider";
import { anthropicProvider } from "./anthropic";
import { codexProvider } from "./codex";
import { compatibleProvider } from "./compatible";
import { cursorProvider } from "./cursor";
import type { InferenceProvider } from "./types";

export type { DeriveRequest, InferenceProvider, ProposeRequest } from "./types";

/**
 * Provider registry. Adding an inference provider takes four steps:
 * 1. Implement `InferenceProvider` in one new file in this folder (wrap the SDK or runner).
 * 2. Add one entry below; the `Record<ProviderKind, …>` type makes a missing entry a compile error.
 * 3. Add one descriptor to `PROVIDERS` in src/shared/provider.ts (label, auth kind, base URL,
 *    key variable, default model). The renderer reads only that table, never provider kinds.
 * 4. Add any new user-facing strings to src/shared/i18n/ in all six languages.
 */
const REGISTRY: Record<ProviderKind, (config: ProviderConfig) => InferenceProvider> = {
  cursor: () => cursorProvider,
  codex: () => codexProvider,
  openai: compatibleProvider,
  anthropic: anthropicProvider,
  openrouter: compatibleProvider,
  ollama: compatibleProvider,
  mlx: compatibleProvider,
  lmstudio: compatibleProvider,
  compatible: compatibleProvider,
};

/** The provider for a saved or IPC configuration, with preset URL and key variable filled in. */
export function providerFor(config: ProviderConfig): InferenceProvider {
  const restored = restoreProvider(config);
  return REGISTRY[restored.kind](restored);
}

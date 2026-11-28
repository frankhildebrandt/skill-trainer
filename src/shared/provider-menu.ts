import type { TranslationKey } from "./i18n";
import { describeProvider, PROVIDER_KINDS, type ProviderFamily, type ProviderKind } from "./provider";

/** One entry of the provider select: a single provider, or a family with a sign-in choice. */
export interface ProviderEntry {
  id: string;
  label: string;
  labelKey?: TranslationKey;
  /** Providers behind the entry; the first is chosen when the entry is selected. */
  kinds: ProviderKind[];
  /** Label of the sign-in choice between `kinds`, for families. */
  choiceKey?: TranslationKey;
}

const FAMILIES: Record<ProviderFamily, { label: string; choiceKey: TranslationKey }> = {
  openai: { label: "OpenAI", choiceKey: "provider.openaiAuth" },
};

/**
 * The provider select in descriptor order. Members of a family (the ChatGPT subscription via
 * Codex and the OpenAI API key) collapse into one entry at the first member's position.
 */
export function providerEntries(): ProviderEntry[] {
  const entries: ProviderEntry[] = [];
  for (const kind of PROVIDER_KINDS) {
    const family = describeProvider(kind).family;
    const existing = family ? entries.find((entry) => entry.id === familyId(family)) : undefined;
    if (existing) existing.kinds.push(kind);
    else entries.push(family ? { id: familyId(family), ...FAMILIES[family], kinds: [kind] } : singleEntry(kind));
  }
  return entries;
}

const ENTRIES = providerEntries();

/** The select entry that holds a provider kind. */
export function entryOf(kind: ProviderKind): ProviderEntry {
  return ENTRIES.find((entry) => entry.kinds.includes(kind))!;
}

function singleEntry(kind: ProviderKind): ProviderEntry {
  const { label, labelKey } = describeProvider(kind);
  return { id: kind, ...(labelKey ? { labelKey } : {}), label, kinds: [kind] };
}

function familyId(family: ProviderFamily): string {
  return `family:${family}`;
}

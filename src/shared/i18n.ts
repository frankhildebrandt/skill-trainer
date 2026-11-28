import { providerMessages } from "./i18n/provider";
import { codexMessages } from "./i18n/codex";
import { anthropicMessages } from "./i18n/anthropic";
import { appMessages } from "./i18n/app";
import { backendMessages } from "./i18n/backend";
import { trainerMessages } from "./i18n/trainer";
import { formMessages } from "./i18n/form";
import { runsMessages } from "./i18n/runs";
import { skillFileMessages } from "./i18n/skill-files";
import { diagnosticMessages } from "./i18n/diagnostics";
import { analysisMessages } from "./i18n/analysis";
import { helpMessages } from "./i18n/help";
import { runnerMessages } from "./i18n/runner";
import { projectMessages } from "./i18n/project";
import { usageMessages } from "./i18n/usage";
import { settingsMessages } from "./i18n/settings";
import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type Locale } from "./i18n/types";

export { DEFAULT_LOCALE, SUPPORTED_LOCALES, type Locale } from "./i18n/types";

export const LANGUAGE_NAMES: Record<Locale, string> = {
  de: "Deutsch",
  en: "English",
  fr: "Français",
  it: "Italiano",
  es: "Español",
  nl: "Nederlands",
};

export const messages = {
  de: { ...providerMessages.de, ...codexMessages.de, ...anthropicMessages.de, ...appMessages.de, ...formMessages.de, ...runsMessages.de, ...trainerMessages.de, ...backendMessages.de, ...skillFileMessages.de, ...diagnosticMessages.de, ...runnerMessages.de, ...analysisMessages.de, ...helpMessages.de, ...usageMessages.de, ...projectMessages.de, ...settingsMessages.de },
  en: { ...providerMessages.en, ...codexMessages.en, ...anthropicMessages.en, ...appMessages.en, ...formMessages.en, ...runsMessages.en, ...trainerMessages.en, ...backendMessages.en, ...skillFileMessages.en, ...diagnosticMessages.en, ...runnerMessages.en, ...analysisMessages.en, ...helpMessages.en, ...usageMessages.en, ...projectMessages.en, ...settingsMessages.en },
  fr: { ...providerMessages.fr, ...codexMessages.fr, ...anthropicMessages.fr, ...appMessages.fr, ...formMessages.fr, ...runsMessages.fr, ...trainerMessages.fr, ...backendMessages.fr, ...skillFileMessages.fr, ...diagnosticMessages.fr, ...runnerMessages.fr, ...analysisMessages.fr, ...helpMessages.fr, ...usageMessages.fr, ...projectMessages.fr, ...settingsMessages.fr },
  it: { ...providerMessages.it, ...codexMessages.it, ...anthropicMessages.it, ...appMessages.it, ...formMessages.it, ...runsMessages.it, ...trainerMessages.it, ...backendMessages.it, ...skillFileMessages.it, ...diagnosticMessages.it, ...runnerMessages.it, ...analysisMessages.it, ...helpMessages.it, ...usageMessages.it, ...projectMessages.it, ...settingsMessages.it },
  es: { ...providerMessages.es, ...codexMessages.es, ...anthropicMessages.es, ...appMessages.es, ...formMessages.es, ...runsMessages.es, ...trainerMessages.es, ...backendMessages.es, ...skillFileMessages.es, ...diagnosticMessages.es, ...runnerMessages.es, ...analysisMessages.es, ...helpMessages.es, ...usageMessages.es, ...projectMessages.es, ...settingsMessages.es },
  nl: { ...providerMessages.nl, ...codexMessages.nl, ...anthropicMessages.nl, ...appMessages.nl, ...formMessages.nl, ...runsMessages.nl, ...trainerMessages.nl, ...backendMessages.nl, ...skillFileMessages.nl, ...diagnosticMessages.nl, ...runnerMessages.nl, ...analysisMessages.nl, ...helpMessages.nl, ...usageMessages.nl, ...projectMessages.nl, ...settingsMessages.nl },
};

export type TranslationKey = keyof typeof messages.de;
export type TranslationValues = Record<string, string | number>;
export type Translate = (key: TranslationKey, values?: TranslationValues) => string;

/** True for one of the supported UI languages. */
export function isLocale(value: unknown): value is Locale {
  return typeof value === "string" && SUPPORTED_LOCALES.includes(value as Locale);
}

/** Match regional system languages (for example fr-CH) in preference order. */
export function resolveLocale(preferred: readonly string[], fallback: Locale = DEFAULT_LOCALE): Locale {
  for (const language of preferred) {
    const base = language.toLowerCase().split(/[-_]/)[0];
    if (isLocale(base)) return base;
  }
  return fallback;
}

/** Looks up a message in the language, falling back to English and German, and fills its `{name}` placeholders. */
export function translate(locale: Locale, key: TranslationKey, values: TranslationValues = {}): string {
  const message = messages[locale]?.[key] ?? messages.en[key] ?? messages.de[key];
  return message.replace(/\{(\w+)\}/g, (token, name: string) =>
    Object.hasOwn(values, name) ? String(values[name]) : token,
  );
}

/** Translator for callers that were not handed the user's language. */
export const defaultTranslate: Translate = (key, values) => translate(DEFAULT_LOCALE, key, values);

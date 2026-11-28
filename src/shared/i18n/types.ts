export const SUPPORTED_LOCALES = ["de", "en", "fr", "it", "es", "nl"] as const;
export type Locale = (typeof SUPPORTED_LOCALES)[number];

/** Language used when neither the user nor the system names a supported one. */
export const DEFAULT_LOCALE: Locale = "en";
export type Translations<T extends Record<string, string>> = Record<Locale, { [K in keyof T]: string }>;

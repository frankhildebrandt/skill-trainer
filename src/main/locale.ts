import { DEFAULT_LOCALE, isLocale, resolveLocale, translate, type Locale, type TranslationKey, type TranslationValues } from "../shared/i18n";
import { readSavedLocale, writeSavedLocale } from "./locale-store";

let current: Locale = DEFAULT_LOCALE;
let ready: Promise<void> = Promise.resolve();
let pendingWrite: Promise<void> = Promise.resolve();

/** Starts in the system language and switches to the saved choice once it has been read. */
export function initLocale(systemLanguages: readonly string[]): void {
  current = resolveLocale(systemLanguages);
  pendingWrite = Promise.resolve();
  ready = readSavedLocale().then((locale) => {
    current = locale;
  });
}

/** Settles once the saved language is known; every IPC call waits for it. */
export function localeReady(): Promise<void> {
  return ready;
}

/** The language the user selected for the app. */
export function currentLocale(): Locale {
  return current;
}

/** Makes a supported language current; anything else is refused and changes nothing. */
export function selectLocale(value: unknown): Locale {
  if (!isLocale(value)) throw new Error(t("backend.invalidLocale"));
  current = value;
  return value;
}

/** Saves the language; writes run one after another, so the last choice wins. */
export function persistLocale(locale: Locale): Promise<void> {
  pendingWrite = pendingWrite.catch(() => undefined).then(() => writeSavedLocale(locale));
  return pendingWrite;
}

/** Translates into the current app language. */
export function t(key: TranslationKey, values?: TranslationValues): string {
  return translate(current, key, values);
}

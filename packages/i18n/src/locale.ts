export type Locale = "bn" | "en";

export const DEFAULT_LOCALE: Locale = "bn";

/** Remembers the visitor's choice between visits. */
export const LOCALE_COOKIE = "occasio_locale";

/** Cookies can hold anything, so every value except a clear "en" becomes Bangla. */
export function toLocale(value: string | undefined): Locale {
  return value === "en" ? "en" : DEFAULT_LOCALE;
}

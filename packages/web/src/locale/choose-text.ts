import type { Locale } from "@occasio/i18n";

/** Staff write everything twice. This picks the text in the visitor's language. */
export function chooseText(locale: Locale, bangla: string, english: string): string {
  return locale === "bn" ? bangla : english;
}

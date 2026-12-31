import type { ClothingSize } from "@occasio/contracts";
import { fillMessage, getMessages, type Locale, toLocaleDigits } from "@occasio/i18n";

/** "XL" stays as it is, and "7-9" becomes "Child, 7–9 years". */
export function formatSize(size: ClothingSize, locale: Locale): string {
  if (!size.includes("-")) return size;
  const years = toLocaleDigits(size.replace("-", "–"), locale);
  return fillMessage(getMessages(locale).registration.childSize, { years });
}

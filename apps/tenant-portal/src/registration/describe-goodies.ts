import type { Ticket } from "@occasio/contracts";
import { fillMessage, getMessages, type Locale } from "@occasio/i18n";
import { chooseText } from "@/locale/choose-text";
import { formatSize } from "./format-size";

/** "T-shirt (size XL), Mug", or nothing for a ticket without goodies. */
export function describeGoodies({ goodies, size }: Ticket, locale: Locale): string {
  const names = goodies.map(({ nameBn, nameEn, needsSize }) => {
    const name = chooseText(locale, nameBn, nameEn);
    if (!needsSize || !size) return name;
    const sizeText = fillMessage(getMessages(locale).ticket.size, {
      size: formatSize(size, locale),
    });
    return `${name} (${sizeText})`;
  });
  return names.join(", ");
}

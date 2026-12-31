import type { ClothingSize, Goody, Ticket } from "@occasio/contracts";
import { fillMessage, getMessages, type Locale } from "@occasio/i18n";
import { chooseText } from "@/locale/choose-text";
import { formatSize } from "./format-size";

/** "T-shirt (size XL)", or only the name when there is no size to tell. */
export function describeGoody(
  { nameBn, nameEn, needsSize }: Goody,
  size: ClothingSize | null,
  locale: Locale,
): string {
  const name = chooseText(locale, nameBn, nameEn);
  if (!needsSize || !size) return name;
  const sizeText = fillMessage(getMessages(locale).ticket.size, { size: formatSize(size, locale) });
  return `${name} (${sizeText})`;
}

/** "T-shirt (size XL), Mug", or nothing for a ticket without goodies. */
export function describeGoodies(
  { goodies, size }: Pick<Ticket, "goodies" | "size">,
  locale: Locale,
): string {
  return goodies.map((goody) => describeGoody(goody, size, locale)).join(", ");
}

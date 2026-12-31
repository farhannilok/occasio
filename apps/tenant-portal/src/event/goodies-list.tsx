import type { Goody } from "@occasio/contracts";
import { getMessages, type Locale } from "@occasio/i18n";
import { Gift } from "lucide-react";
import { chooseText } from "@/locale/choose-text";

/** Shows nothing for the many tickets that come without goodies. */
export function GoodiesList({ goodies, locale }: { goodies: Goody[]; locale: Locale }) {
  if (goodies.length === 0) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-2" aria-label={getMessages(locale).ticket.goodies}>
      {goodies.map(({ nameBn, nameEn }) => (
        <li
          key={nameEn}
          className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium"
        >
          <Gift aria-hidden="true" className="size-3.5 text-primary" />
          {chooseText(locale, nameBn, nameEn)}
        </li>
      ))}
    </ul>
  );
}

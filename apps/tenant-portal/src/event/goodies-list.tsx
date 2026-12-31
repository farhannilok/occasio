import type { ClothingSize, Goody } from "@occasio/contracts";
import { getMessages, type Locale } from "@occasio/i18n";
import { Gift } from "lucide-react";
import { describeGoody } from "@/registration/describe-goodies";

interface GoodiesListProps {
  goodies: Goody[];
  /** Known only after someone has registered. */
  size?: ClothingSize | null;
  locale: Locale;
}

/** Shows nothing for the many tickets that come without goodies. */
export function GoodiesList({ goodies, size = null, locale }: GoodiesListProps) {
  if (goodies.length === 0) return null;
  return (
    <ul className="mt-2 flex flex-wrap gap-2" aria-label={getMessages(locale).ticket.goodies}>
      {goodies.map((goody) => (
        <li
          key={goody.nameEn}
          className="inline-flex items-center gap-1.5 rounded-full bg-secondary px-3 py-1 text-xs font-medium"
        >
          <Gift aria-hidden="true" className="size-3.5 text-primary" />
          {describeGoody(goody, size, locale)}
        </li>
      ))}
    </ul>
  );
}

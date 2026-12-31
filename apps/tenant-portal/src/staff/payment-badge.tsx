import type { GuestListEntry } from "@occasio/contracts";
import { getMessages, type Locale } from "@occasio/i18n";

const COLOURS: Record<GuestListEntry["status"], string> = {
  confirmed: "bg-primary text-primary-foreground",
  pending: "bg-highlight text-highlight-foreground",
};

interface PaymentBadgeProps {
  status: GuestListEntry["status"];
  locale: Locale;
}

export function PaymentBadge({ status, locale }: PaymentBadgeProps) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap ${COLOURS[status]}`}
    >
      {getMessages(locale).guestList[status]}
    </span>
  );
}

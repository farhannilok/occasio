import type { ListedOrganization } from "@occasio/contracts";
import { getMessages, type Locale } from "@occasio/i18n";

const COLOURS: Record<ListedOrganization["status"], string> = {
  active: "bg-primary text-primary-foreground",
  suspended: "bg-destructive/10 text-destructive",
};

interface StatusBadgeProps {
  status: ListedOrganization["status"];
  locale: Locale;
}

export function StatusBadge({ status, locale }: StatusBadgeProps) {
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap ${COLOURS[status]}`}
    >
      {getMessages(locale).platform[status]}
    </span>
  );
}

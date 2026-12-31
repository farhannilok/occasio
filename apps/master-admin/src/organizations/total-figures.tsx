import type { ListedOrganization } from "@occasio/contracts";
import { fillMessage, formatNumber, getMessages, type Locale } from "@occasio/i18n";
import { Figure } from "@occasio/web";
import { Building2, CalendarDays, TrendingUp, Users } from "lucide-react";

interface TotalFiguresProps {
  organizations: ListedOrganization[];
  locale: Locale;
}

/** All organizations together. */
export function TotalFigures({ organizations, locale }: TotalFiguresProps) {
  const texts = getMessages(locale).platform;
  const add = (field: "eventCount" | "registrationCount" | "recentRegistrationCount") =>
    formatNumber(
      organizations.reduce((sum, organization) => sum + organization[field], 0),
      locale,
    );
  const activeCount = organizations.filter(({ status }) => status === "active").length;

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <Figure
        label={texts.activeOrganizations}
        value={fillMessage(texts.activeOfAll, {
          active: formatNumber(activeCount, locale),
          total: formatNumber(organizations.length, locale),
        })}
        icon={Building2}
      />
      <Figure label={texts.events} value={add("eventCount")} icon={CalendarDays} />
      <Figure label={texts.registrations} value={add("registrationCount")} icon={Users} />
      <Figure
        label={texts.recentRegistrations}
        value={add("recentRegistrationCount")}
        icon={TrendingUp}
      />
    </div>
  );
}

import type { Event } from "@occasio/contracts";
import { formatDate, type Locale } from "@occasio/i18n";
import { Card } from "@occasio/ui";
import { CalendarDays, MapPin } from "lucide-react";
import Link from "next/link";
import { chooseText } from "@/locale/choose-text";
import { EventBadge } from "./event-badge";
import { EventBanner } from "./event-banner";

interface EventCardProps {
  event: Event;
  href: string;
  /** One level below the heading above the cards. */
  headingLevel: "h2" | "h3";
  locale: Locale;
}

export function EventCard({ event, href, headingLevel: Heading, locale }: EventCardProps) {
  const venue = chooseText(locale, event.venueBn, event.venueEn);

  return (
    <Card className="relative overflow-hidden p-0 transition-shadow hover:shadow-md sm:p-0">
      <EventBanner event={event} locale={locale} />
      <div className="grid content-start gap-4 p-5 sm:p-6">
        <div>
          <EventBadge event={event} locale={locale} />
        </div>
        <div className="grid gap-1">
          <Heading className="text-xl font-semibold text-balance">
            {/* The invisible layer makes the whole card a link, while its name stays short. */}
            <Link href={href} className="after:absolute after:inset-0">
              {chooseText(locale, event.titleBn, event.titleEn)}
            </Link>
          </Heading>
          <p className="text-muted-foreground">
            {chooseText(locale, event.taglineBn, event.taglineEn)}
          </p>
        </div>
        <ul className="grid gap-2 text-sm">
          <li className="flex items-center gap-2">
            <CalendarDays aria-hidden="true" className="size-4 shrink-0 text-primary" />
            {formatDate(new Date(event.startsAt), locale)}
          </li>
          {venue && (
            <li className="flex items-center gap-2">
              <MapPin aria-hidden="true" className="size-4 shrink-0 text-primary" />
              {venue}
            </li>
          )}
        </ul>
      </div>
    </Card>
  );
}

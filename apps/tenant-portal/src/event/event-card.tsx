import type { Event } from "@occasio/contracts";
import { formatDate, type Locale } from "@occasio/i18n";
import { Card } from "@occasio/ui";
import { CalendarDays, MapPin } from "lucide-react";
import Link from "next/link";
import { chooseText } from "@/locale/choose-text";
import { EventBadge } from "./event-badge";

export function EventCard({ event, locale }: { event: Event; locale: Locale }) {
  const venue = chooseText(locale, event.venueBn, event.venueEn);

  return (
    <Card className="relative grid content-start gap-4 transition-shadow hover:shadow-md">
      <div>
        <EventBadge event={event} locale={locale} />
      </div>
      <div className="grid gap-1">
        <h3 className="text-xl font-semibold text-balance">
          {/* The invisible layer makes the whole card a link, while its name stays short. */}
          <Link href={`/events/${event.slug}`} className="after:absolute after:inset-0">
            {chooseText(locale, event.titleBn, event.titleEn)}
          </Link>
        </h3>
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
    </Card>
  );
}

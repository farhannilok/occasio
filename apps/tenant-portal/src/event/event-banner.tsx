import type { Event } from "@occasio/contracts";
import { formatDayAndMonth, type Locale } from "@occasio/i18n";
import { classNames } from "@occasio/ui";
import { BRAND_COLOURS } from "@/components/brand-colours";

interface EventBannerProps {
  event: Pick<Event, "bannerImageId" | "startsAt">;
  locale: Locale;
  className?: string;
}

/** The event's picture. Without one, its date fills the same space. */
export function EventBanner({ event, locale, className }: EventBannerProps) {
  if (!event.bannerImageId) {
    return (
      <div
        {...BRAND_COLOURS}
        // The date is written on the card as well.
        aria-hidden="true"
        className={classNames(
          "grid aspect-2/1 place-content-center bg-primary text-4xl font-bold text-primary-foreground",
          className,
        )}
      >
        {formatDayAndMonth(new Date(event.startsAt), locale)}
      </div>
    );
  }
  return (
    <img
      src={`/api/images/${event.bannerImageId}`}
      // Decoration: the title always stands beside it.
      alt=""
      loading="lazy"
      className={classNames("aspect-2/1 w-full bg-muted object-cover", className)}
    />
  );
}

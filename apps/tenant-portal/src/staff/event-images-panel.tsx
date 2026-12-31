import type { Event } from "@occasio/contracts";
import { getMessages, type Locale } from "@occasio/i18n";
import { Card } from "@occasio/ui";
import { EventBanner } from "@/event/event-banner";
import { ImageUpload } from "@/form/image-upload";

export function EventImagesPanel({ event, locale }: { event: Event; locale: Locale }) {
  const texts = getMessages(locale).eventImages;
  const path = `/staff/events/${event.id}/images`;
  return (
    <Card className="grid grid-cols-1 gap-6">
      <h2 className="text-lg font-semibold">{texts.title}</h2>
      <section className="grid gap-3">
        <h3 className="font-medium">{texts.banner}</h3>
        <ImageUpload
          path={`${path}/banner`}
          label={texts.banner}
          hint={texts.bannerHint}
          preview={
            event.bannerImageId && (
              <EventBanner event={event} locale={locale} className="max-w-sm rounded-xl border" />
            )
          }
        />
      </section>
      <section className="grid gap-3">
        <h3 className="font-medium">{texts.poster}</h3>
        <ImageUpload
          path={`${path}/poster`}
          label={texts.poster}
          hint={texts.posterHint}
          preview={
            event.posterImageId && (
              <img
                src={`/api/images/${event.posterImageId}`}
                alt=""
                className="max-h-48 max-w-full rounded-xl border"
              />
            )
          }
        />
      </section>
    </Card>
  );
}

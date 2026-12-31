import { fillMessage, getMessages, type Locale } from "@occasio/i18n";
import { Button } from "@occasio/ui";
import { Maximize2 } from "lucide-react";

interface EventPosterProps {
  posterImageId: string;
  /** The title of the event. */
  title: string;
  locale: Locale;
}

export function EventPoster({ posterImageId, title, locale }: EventPosterProps) {
  const texts = getMessages(locale).eventImages;
  const address = `/api/images/${posterImageId}`;
  return (
    <section className="grid justify-items-start gap-3">
      <h2 className="text-2xl font-semibold">{texts.poster}</h2>
      <img
        src={address}
        alt={fillMessage(texts.posterOf, { title })}
        loading="lazy"
        className="max-h-[36rem] max-w-full rounded-2xl border bg-muted"
      />
      <Button asChild variant="outline">
        <a href={address} target="_blank" rel="noopener">
          <Maximize2 aria-hidden="true" />
          {texts.openPoster}
        </a>
      </Button>
    </section>
  );
}

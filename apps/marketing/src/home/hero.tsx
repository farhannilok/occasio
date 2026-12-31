import { getMessages, type Locale } from "@occasio/i18n";
import { Button } from "@occasio/ui";
import { SampleTicket } from "./sample-ticket";

interface HeroProps {
  hasContact: boolean;
  locale: Locale;
}

export function Hero({ hasContact, locale }: HeroProps) {
  const texts = getMessages(locale).marketing;
  return (
    // The same deep green in dark mode. Its focus ring is yellow to stand out.
    <section
      data-theme="guest"
      data-appearance="light"
      className="bg-primary px-4 text-primary-foreground sm:px-6 [--ring:var(--highlight)]"
    >
      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-12 py-14 sm:py-20 lg:grid-cols-[1fr_1.05fr] lg:py-24">
        <div className="grid justify-items-start gap-6">
          <h1 className="max-w-xl text-4xl leading-tight font-semibold text-balance sm:text-5xl">
            {texts.headline}
          </h1>
          <p className="max-w-lg text-lg text-primary-foreground/90">{texts.introduction}</p>
          <div className="flex flex-wrap gap-3">
            <Button asChild variant="highlight" size="lg">
              <a href="#how-it-works">{texts.seeHow}</a>
            </Button>
            {hasContact && (
              <Button asChild variant="ghost" size="lg">
                <a href="#contact">{texts.contactUs}</a>
              </Button>
            )}
          </div>
        </div>
        <SampleTicket locale={locale} />
      </div>
    </section>
  );
}

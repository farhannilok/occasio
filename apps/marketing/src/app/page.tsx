import { getMessages } from "@occasio/i18n";
import { readLocale } from "@occasio/web/server";
import { Closing } from "@/home/closing";
import { Features } from "@/home/features";
import { Hero } from "@/home/hero";
import { HowItWorks } from "@/home/how-it-works";
import { Prices } from "@/home/prices";
import { Questions } from "@/home/questions";
import { readContact } from "@/home/read-contact";
import { SiteFooter } from "@/home/site-footer";
import { SiteHeader } from "@/home/site-header";

export default async function HomePage() {
  const locale = await readLocale();
  const contact = readContact();
  return (
    <>
      <a
        href="#content"
        className="sr-only z-20 rounded-md bg-card focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:px-4 focus:py-2"
      >
        {getMessages(locale).marketing.skipToContent}
      </a>
      <SiteHeader locale={locale} />
      <main id="content">
        <Hero hasContact={contact !== null} locale={locale} />
        <HowItWorks locale={locale} />
        <Features locale={locale} />
        <Prices hasContact={contact !== null} locale={locale} />
        <Questions locale={locale} />
        <Closing contact={contact} locale={locale} />
      </main>
      <SiteFooter locale={locale} />
    </>
  );
}

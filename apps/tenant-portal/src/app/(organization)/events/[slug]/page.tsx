import type { EventWithTickets, OfferedTicketType } from "@occasio/contracts";
import { formatDate, formatTaka, formatTime, getMessages, type Locale } from "@occasio/i18n";
import { Button, Card } from "@occasio/ui";
import { CalendarDays, Clock, MapPin } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readEvent, readRegistrations, readSiteAddress } from "@/api/server";
import { BRAND_COLOURS } from "@/components/brand-colours";
import { EventBanner } from "@/event/event-banner";
import { EventPoster } from "@/event/event-poster";
import { readEventStage } from "@/event/event-stage";
import { GoodiesList } from "@/event/goodies-list";
import { RegistrationCountdown } from "@/event/registration-countdown";
import { ShareButton } from "@/event/share-button";
import { chooseText } from "@/locale/choose-text";
import { readLocale } from "@/locale/read-locale";
import { readRegistrationStage } from "@/registration/registration-stage";

export async function generateMetadata({ params }: PageProps<"/events/[slug]">): Promise<Metadata> {
  const event = await readEvent((await params).slug);
  if (!event) return {};
  const locale = await readLocale();
  const title = chooseText(locale, event.titleBn, event.titleEn);
  const description = chooseText(locale, event.taglineBn, event.taglineEn);
  const imageId = event.bannerImageId ?? event.posterImageId;
  return {
    title,
    description,
    metadataBase: await readSiteAddress(),
    // What Facebook, WhatsApp and Messenger show when someone shares the link.
    openGraph: {
      title,
      description,
      url: `/events/${event.slug}`,
      images: imageId ? [`/api/images/${imageId}`] : [],
    },
  };
}

export default async function EventPage({ params }: PageProps<"/events/[slug]">) {
  const event = await readEvent((await params).slug);
  if (!event) notFound();

  const locale = await readLocale();
  const messages = getMessages(locale).event;
  const title = chooseText(locale, event.titleBn, event.titleEn);
  const description = chooseText(locale, event.descriptionBn, event.descriptionEn);

  return (
    <article className="grid gap-10">
      <header
        {...BRAND_COLOURS}
        className="overflow-hidden rounded-3xl bg-primary text-primary-foreground"
      >
        {event.bannerImageId && <EventBanner event={event} locale={locale} />}
        <div className="grid gap-5 px-6 py-10 sm:px-12 sm:py-14">
          <div className="grid gap-2">
            <h1 className="text-3xl font-bold text-balance sm:text-5xl">{title}</h1>
            <p className="text-lg text-pretty">
              {chooseText(locale, event.taglineBn, event.taglineEn)}
            </p>
          </div>
          <EventFacts event={event} locale={locale} />
        </div>
      </header>

      <div className="grid items-start gap-8 lg:grid-cols-[1fr_22rem]">
        <div className="grid gap-10 lg:order-first">
          {description && (
            <section className="grid gap-3">
              <h2 className="text-2xl font-semibold">{messages.about}</h2>
              {/* Shown as plain text, so nothing written here can run as code. */}
              <p className="whitespace-pre-line text-pretty">{description}</p>
            </section>
          )}
          <section className="grid gap-4">
            <h2 className="text-2xl font-semibold">{messages.tickets}</h2>
            <ul className="grid gap-3">
              {event.ticketTypes.map((ticketType) => (
                <TicketTypeRow key={ticketType.id} ticketType={ticketType} locale={locale} />
              ))}
            </ul>
          </section>
          {event.posterImageId && (
            <EventPoster posterImageId={event.posterImageId} title={title} locale={locale} />
          )}
        </div>
        <RegistrationPanel event={event} locale={locale} />
      </div>
    </article>
  );
}

function EventFacts({ event, locale }: { event: EventWithTickets; locale: Locale }) {
  const startsAt = new Date(event.startsAt);
  const facts = [
    { Icon: CalendarDays, text: formatDate(startsAt, locale) },
    { Icon: Clock, text: formatTime(startsAt, locale) },
    { Icon: MapPin, text: chooseText(locale, event.venueBn, event.venueEn) },
  ];
  return (
    <ul className="flex flex-wrap gap-x-6 gap-y-2">
      {facts.map(
        ({ Icon, text }) =>
          text && (
            <li key={text} className="flex items-center gap-2">
              <Icon aria-hidden="true" className="size-5 shrink-0 text-highlight" />
              {text}
            </li>
          ),
      )}
    </ul>
  );
}

function RegistrationPanel({ event, locale }: { event: EventWithTickets; locale: Locale }) {
  const messages = getMessages(locale).event;
  const stage = readEventStage(event, new Date(event.serverNow));
  const closesAt = new Date(event.registrationClosesAt);

  return (
    // First on phones, where visitors should not have to scroll for the deadline.
    <Card className="order-first grid gap-4 lg:sticky lg:top-6 lg:order-last">
      <h2 className="text-lg font-semibold">
        {stage === "registrationOpen" ? messages.closesIn : messages[stage]}
      </h2>
      {stage === "registrationOpen" && (
        <>
          <RegistrationCountdown
            closesAt={event.registrationClosesAt}
            serverNow={event.serverNow}
          />
          <p className="text-sm text-muted-foreground">
            {messages.lastMoment}: {formatDate(closesAt, locale)}, {formatTime(closesAt, locale)}
          </p>
        </>
      )}
      <RegistrationLink event={event} isOpen={stage === "registrationOpen"} locale={locale} />
      <div className="flex flex-wrap items-center gap-3 border-t pt-4">
        <ShareButton title={chooseText(locale, event.titleBn, event.titleEn)} />
      </div>
    </Card>
  );
}

interface RegistrationLinkProps {
  event: EventWithTickets;
  isOpen: boolean;
  locale: Locale;
}

/** The next step for this visitor: register, finish paying, see their tickets or get more. */
async function RegistrationLink({ event, isOpen, locale }: RegistrationLinkProps) {
  const texts = getMessages(locale).registration;
  const own = (await readRegistrations()).filter(({ event: { slug } }) => slug === event.slug);
  const unpaid = own.find((one) => readRegistrationStage(one) === "waitingForPayment");
  const [latest, ...earlier] = own.filter((one) => one.status === "confirmed");
  const isSoldOut = event.ticketTypes.every((ticketType) => ticketType.isSoldOut);

  return (
    <div className="flex flex-wrap items-center gap-3">
      {latest && (
        <Button asChild size="lg">
          <Link href={earlier.length > 0 ? "/registrations" : `/registrations/${latest.id}`}>
            {texts.viewTicket}
          </Link>
        </Button>
      )}
      {unpaid && (
        <Button asChild size="lg" variant="highlight">
          <Link href={`/registrations/${unpaid.id}`}>{texts.completePayment}</Link>
        </Button>
      )}
      {isOpen && !unpaid && !isSoldOut && (
        <Button asChild size="lg" variant={latest ? "outline" : "highlight"}>
          <Link href={`/events/${event.slug}/register`}>
            {latest ? texts.getMore : texts.register}
          </Link>
        </Button>
      )}
      {isOpen && !unpaid && !latest && isSoldOut && (
        <p className="font-medium">{texts.allSoldOut}</p>
      )}
    </div>
  );
}

function TicketTypeRow({ ticketType, locale }: { ticketType: OfferedTicketType; locale: Locale }) {
  const { pricePaisa } = ticketType;
  return (
    <li className="flex items-center justify-between gap-4 rounded-xl border bg-card p-4">
      <div>
        <h3 className="font-medium">{chooseText(locale, ticketType.nameBn, ticketType.nameEn)}</h3>
        <p className="text-sm text-muted-foreground">
          {chooseText(locale, ticketType.descriptionBn, ticketType.descriptionEn)}
        </p>
        <GoodiesList goodies={ticketType.goodies} locale={locale} />
      </div>
      <span className="shrink-0 text-lg font-semibold text-primary">
        {ticketType.isSoldOut && getMessages(locale).registration.soldOut}
        {!ticketType.isSoldOut &&
          (pricePaisa === 0 ? getMessages(locale).event.free : formatTaka(pricePaisa, locale))}
      </span>
    </li>
  );
}

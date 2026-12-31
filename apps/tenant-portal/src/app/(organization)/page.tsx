import { getMessages } from "@occasio/i18n";
import { CalendarDays } from "lucide-react";
import { notFound } from "next/navigation";
import { readEvents, readOrganization } from "@/api/server";
import { BRAND_COLOURS } from "@/components/brand-colours";
import { OrganizationLogo } from "@/components/organization-logo";
import { EventCard } from "@/event/event-card";
import { chooseText } from "@/locale/choose-text";
import { readLocale } from "@/locale/read-locale";

export default async function HomePage() {
  const organization = await readOrganization();
  if (!organization) notFound();

  const locale = await readLocale();
  const messages = getMessages(locale).home;
  const events = await readEvents();

  return (
    <div className="grid gap-12">
      <section className="relative animate-in overflow-hidden rounded-3xl duration-500 fade-in slide-in-from-bottom-2">
        <div
          {...BRAND_COLOURS}
          className="bg-primary px-8 py-14 text-primary-foreground sm:px-16 sm:py-20"
        >
          <OrganizationLogo
            organization={organization}
            className="mb-6 size-20 rounded-2xl bg-card p-2"
          />
          <p className="font-medium text-highlight">{messages.welcome}</p>
          <h1 className="mt-2 text-4xl font-bold text-balance sm:text-5xl">
            {chooseText(locale, organization.nameBn, organization.nameEn)}
          </h1>
          <p className="mt-4 max-w-lg text-lg text-pretty">{messages.introduction}</p>
        </div>
        <TicketNotches />
      </section>

      <section className="grid gap-5">
        <h2 className="text-2xl font-semibold">{messages.events}</h2>
        {events.length > 0 ? (
          <div className="grid gap-5 sm:grid-cols-2">
            {events.map((event) => (
              <EventCard
                key={event.id}
                event={event}
                href={`/events/${event.slug}`}
                headingLevel="h3"
                locale={locale}
              />
            ))}
          </div>
        ) : (
          <div className="grid justify-items-center gap-2 rounded-2xl border border-dashed border-input px-6 py-14 text-center">
            <CalendarDays aria-hidden="true" className="size-10 text-primary" />
            <p className="text-lg font-medium">{messages.noEvents}</p>
            <p className="text-muted-foreground">{messages.noEventsHint}</p>
          </div>
        )}
      </section>
    </div>
  );
}

/** The two punched holes that make the welcome panel look like a ticket. */
function TicketNotches() {
  const notch = "absolute top-1/2 size-8 -translate-y-1/2 rounded-full bg-background";
  return (
    <>
      <span className={`${notch} -left-4`} />
      <span className={`${notch} -right-4`} />
    </>
  );
}

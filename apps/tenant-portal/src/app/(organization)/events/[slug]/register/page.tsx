import { getMessages } from "@occasio/i18n";
import { notFound, redirect } from "next/navigation";
import { readEvent, readRegistrations, requireGuest } from "@/api/server";
import { readEventStage } from "@/event/event-stage";
import { chooseText } from "@/locale/choose-text";
import { readLocale } from "@/locale/read-locale";
import { RegistrationForm } from "@/registration/registration-form";

export default async function RegisterPage({ params }: PageProps<"/events/[slug]/register">) {
  const { slug } = await params;
  const event = await readEvent(slug);
  if (!event) notFound();
  const guest = await requireGuest(`/events/${slug}/register`);

  // The event's page explains why, when registration is closed.
  if (readEventStage(event, new Date(event.serverNow)) !== "registrationOpen") {
    redirect(`/events/${slug}`);
  }
  const own = (await readRegistrations()).filter((one) => one.event.slug === slug);
  const unpaid = own.find((one) => one.status === "pending");
  const isGuestComing = !own.some(
    (one) => one.status === "confirmed" && one.tickets.some((ticket) => ticket.isForGuest),
  );
  const available = event.ticketTypes.filter((ticketType) => !ticketType.isSoldOut);
  // With only one kind of ticket there is nothing to choose.
  const defaultTypeId = available.length === 1 ? (available[0]?.id ?? "") : "";
  const initialTickets = unpaid?.tickets.map(({ attendeeName, ticketType, size }) => ({
    attendeeName,
    size: size ?? undefined,
    ticketTypeId: ticketType.id,
  })) ?? [{ attendeeName: (isGuestComing && guest.name) || "", ticketTypeId: defaultTypeId }];

  const locale = await readLocale();
  return (
    <div className="mx-auto grid max-w-xl grid-cols-1 gap-6">
      <header>
        <p className="text-muted-foreground">{getMessages(locale).registration.title}</p>
        <h1 className="text-2xl font-semibold text-balance">
          {chooseText(locale, event.titleBn, event.titleEn)}
        </h1>
      </header>
      <RegistrationForm
        event={event}
        initialTickets={initialTickets}
        guest={guest}
        isGuestComing={isGuestComing}
      />
    </div>
  );
}

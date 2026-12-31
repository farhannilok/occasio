import { formatTaka, getMessages } from "@occasio/i18n";
import { Button, Card } from "@occasio/ui";
import Link from "next/link";
import { notFound } from "next/navigation";
import { readOrganization, readRegistration, requireGuest } from "@/api/server";
import { chooseText } from "@/locale/choose-text";
import { readLocale } from "@/locale/read-locale";
import { EntryTicket } from "@/registration/entry-ticket";
import { PaymentForm } from "@/registration/payment-form";
import { PrintButton } from "@/registration/print-button";
import { PrintedTickets } from "@/registration/printed-tickets";
import { readRegistrationStage } from "@/registration/registration-stage";

/** Shows the ticket once it is paid for, and until then the way to pay. */
export default async function RegistrationPage({
  params,
}: PageProps<"/registrations/[registrationId]">) {
  const { registrationId } = await params;
  const { photoImageId } = await requireGuest(`/registrations/${registrationId}`);
  const registration = await readRegistration(registrationId);
  const organization = await readOrganization();
  if (!registration || !organization) notFound();

  const locale = await readLocale();
  const messages = getMessages(locale);
  const { event, tickets } = registration;

  if (registration.status === "confirmed") {
    return (
      <>
        <div className="mx-auto grid max-w-3xl grid-cols-1 gap-6 print:hidden">
          <div className="text-center">
            <p className="text-2xl font-semibold text-primary">{messages.ticket.ready}</p>
            <p className="text-muted-foreground">{messages.ticket.instructions}</p>
          </div>
          {tickets.map(
            (ticket) =>
              ticket.code && (
                <EntryTicket
                  key={ticket.id}
                  event={event}
                  ticket={ticket}
                  code={ticket.code}
                  photoImageId={ticket.isForGuest ? photoImageId : null}
                  organization={organization}
                  locale={locale}
                />
              ),
          )}
          <div className="justify-self-center">
            <PrintButton />
          </div>
        </div>
        <PrintedTickets
          registration={registration}
          photoImageId={photoImageId}
          organization={organization}
          locale={locale}
        />
      </>
    );
  }

  return (
    <div className="mx-auto grid max-w-xl grid-cols-1 gap-6">
      <h1 className="text-2xl font-semibold">{messages.payment.title}</h1>
      <Card className="grid gap-1">
        <p className="text-lg font-semibold">{chooseText(locale, event.titleBn, event.titleEn)}</p>
        <ul className="grid gap-1 text-muted-foreground">
          {tickets.map(({ id, attendeeName, ticketType, pricePaisa }) => (
            <li key={id} className="flex justify-between gap-3">
              <span className="min-w-0 break-words">
                {attendeeName} · {chooseText(locale, ticketType.nameBn, ticketType.nameEn)}
              </span>
              <span className="shrink-0">{formatTaka(pricePaisa, locale)}</span>
            </li>
          ))}
        </ul>
        <p className="mt-3 flex justify-between border-t pt-3 font-semibold">
          <span>{messages.payment.total}</span>
          <span>{formatTaka(registration.amountPaisa, locale)}</span>
        </p>
      </Card>
      {readRegistrationStage(registration) === "waitingForPayment" ? (
        <>
          <PaymentForm registration={registration} />
          <Button asChild variant="ghost" className="justify-self-center">
            <Link href={`/events/${event.slug}/register`}>
              {messages.registration.changeTickets}
            </Link>
          </Button>
        </>
      ) : (
        <Card className="grid justify-items-center gap-4 text-center">
          <p>{messages.errors.RESERVATION_EXPIRED}</p>
          <Button asChild>
            <Link href={`/events/${event.slug}/register`}>
              {messages.registration.registerAgain}
            </Link>
          </Button>
        </Card>
      )}
    </div>
  );
}

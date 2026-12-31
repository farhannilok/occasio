import type { Organization, Registration, Ticket } from "@occasio/contracts";
import { fillMessage, formatDate, formatTime, getMessages, type Locale } from "@occasio/i18n";
import { OrganizationLogo } from "@/components/organization-logo";
import { QrCode } from "@/components/qr-code";
import { chooseText } from "@/locale/choose-text";
import { formatSize } from "./format-size";

interface EntryTicketProps {
  event: Registration["event"];
  ticket: Ticket;
  /** The ticket's code, which exists once it is paid for. */
  code: string;
  organization: Organization;
  locale: Locale;
}

/** The ticket of one person, on screen and on paper. */
export function EntryTicket({ event, ticket, code, organization, locale }: EntryTicketProps) {
  const texts = getMessages(locale).ticket;
  const { ticketType, attendeeName, size } = ticket;
  const goodies = ticket.goodies.map(({ nameBn, nameEn, needsSize }) => {
    const name = chooseText(locale, nameBn, nameEn);
    return needsSize && size
      ? `${name} (${fillMessage(texts.size, { size: formatSize(size, locale) })})`
      : name;
  });
  const startsAt = new Date(event.startsAt);
  const facts = [
    { label: texts.attendee, value: attendeeName },
    { label: texts.type, value: chooseText(locale, ticketType.nameBn, ticketType.nameEn) },
    {
      label: texts.date,
      value: `${formatDate(startsAt, locale)}, ${formatTime(startsAt, locale)}`,
    },
    { label: texts.venue, value: chooseText(locale, event.venueBn, event.venueEn) },
    { label: texts.goodies, value: goodies.join(", ") },
  ];

  return (
    <article className="break-inside-avoid overflow-hidden rounded-3xl border bg-card shadow-lg print:shadow-none print:[print-color-adjust:exact] md:grid md:grid-cols-[1fr_17rem]">
      <div className="grid content-between gap-8 bg-primary p-6 text-primary-foreground sm:p-8">
        <div className="flex items-center gap-3">
          <OrganizationLogo
            organization={organization}
            className="size-12 rounded-xl bg-card p-1"
          />
          <p className="font-medium">
            {chooseText(locale, organization.nameBn, organization.nameEn)}
          </p>
        </div>
        <div>
          <p className="font-medium text-highlight">{texts.title}</p>
          <h1 className="text-3xl font-bold text-balance sm:text-4xl">
            {chooseText(locale, event.titleBn, event.titleEn)}
          </h1>
        </div>
        <dl className="grid gap-4 sm:grid-cols-2">
          {facts.map(
            ({ label, value }) =>
              value && (
                <div key={label}>
                  <dt className="text-sm opacity-80">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ),
          )}
        </dl>
      </div>

      <div className="relative grid content-center justify-items-center gap-4 border-t-2 border-dashed border-input p-8 text-center md:border-t-0 md:border-l-2">
        <Notch className="-top-4 -left-4" />
        <Notch className="-top-4 -right-4 md:top-auto md:right-auto md:-bottom-4 md:-left-4" />
        <div className="w-full max-w-52">
          <QrCode text={code} label={texts.qrLabel} />
        </div>
        <p>
          <span className="block text-sm text-muted-foreground">{texts.code}</span>
          <span className="font-mono text-lg font-semibold tracking-wide">{code}</span>
        </p>
      </div>
    </article>
  );
}

/** The punched holes where a paper ticket is torn. */
function Notch({ className }: { className: string }) {
  return <span className={`absolute size-8 rounded-full bg-background ${className}`} />;
}

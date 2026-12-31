import type { Organization, Registration } from "@occasio/contracts";
import { formatDate, formatTime, getMessages, type Locale } from "@occasio/i18n";
import { LogoMark } from "@occasio/ui";
import { BRAND_COLOURS } from "@/components/brand-colours";
import { OrganizationLogo } from "@/components/organization-logo";
import { QrCode } from "@/components/qr-code";
import { GuestPhoto } from "@/guest/guest-photo";
import { chooseText } from "@/locale/choose-text";
import { describeGoodies } from "./describe-goodies";

/** Three tickets of 78 mm, with room to cut between them, fit on A4 and on US Letter. */
const TICKETS_PER_PAGE = 3;

interface PrintedTicketsProps {
  registration: Registration;
  photoImageId: string | null;
  organization: Organization;
  locale: Locale;
}

/** Appears only on paper: mostly white to save ink, and sized to cut out and carry. */
export function PrintedTickets({
  registration,
  photoImageId,
  organization,
  locale,
}: PrintedTicketsProps) {
  const { tickets } = registration;
  const pageCount = Math.ceil(tickets.length / TICKETS_PER_PAGE);
  const pages = Array.from({ length: pageCount }, (_, page) =>
    tickets.slice(page * TICKETS_PER_PAGE, (page + 1) * TICKETS_PER_PAGE),
  );

  return (
    <div {...BRAND_COLOURS} className="ticket-paper hidden text-foreground print:block">
      {pages.map((ticketsOnPage) => (
        <section
          key={ticketsOnPage[0]?.id}
          className="grid content-start gap-[6mm] p-[12mm] not-last:break-after-page"
        >
          {ticketsOnPage.map((ticket) => (
            <PrintedTicket
              key={ticket.id}
              ticket={ticket}
              event={registration.event}
              photoImageId={ticket.isForGuest ? photoImageId : null}
              organization={organization}
              locale={locale}
            />
          ))}
        </section>
      ))}
    </div>
  );
}

interface PrintedTicketProps {
  ticket: Registration["tickets"][number];
  event: Registration["event"];
  photoImageId: string | null;
  organization: Organization;
  locale: Locale;
}

function PrintedTicket({ ticket, event, photoImageId, organization, locale }: PrintedTicketProps) {
  const texts = getMessages(locale).ticket;
  const startsAt = new Date(event.startsAt);
  const facts = [
    {
      label: texts.date,
      value: formatDate(startsAt, locale),
      detail: formatTime(startsAt, locale),
    },
    { label: texts.venue, value: chooseText(locale, event.venueBn, event.venueEn) },
    {
      label: texts.type,
      value: chooseText(locale, ticket.ticketType.nameBn, ticket.ticketType.nameEn),
    },
    { label: texts.goodies, value: describeGoodies(ticket, locale) },
  ];

  return (
    <article className="grid h-[78mm] grid-cols-[1fr_54mm] overflow-hidden rounded-[4mm] border border-primary bg-card">
      <div className="flex min-w-0 flex-col">
        <header className="flex h-[15mm] shrink-0 items-center gap-[3mm] bg-primary px-[6mm] text-primary-foreground">
          <OrganizationLogo
            organization={organization}
            className="size-[10mm] rounded-[2mm] bg-card p-[1mm]"
          />
          <p className="mr-auto line-clamp-2 text-[11pt] leading-tight font-semibold">
            {chooseText(locale, organization.nameBn, organization.nameEn)}
          </p>
          <p className="shrink-0 text-[10pt] font-semibold text-highlight">{texts.title}</p>
        </header>

        <div className="flex min-h-0 grow flex-col justify-between px-[6mm] py-[4mm]">
          <div className="flex items-start justify-between gap-[4mm]">
            <div>
              <h2 className="line-clamp-1 text-[17pt] font-bold text-primary">
                {chooseText(locale, event.titleBn, event.titleEn)}
              </h2>
              <p className="mt-[1mm] text-[8pt] text-muted-foreground">{texts.attendee}</p>
              <p className="line-clamp-2 text-[14pt] leading-tight font-semibold">
                {ticket.attendeeName}
              </p>
            </div>
            {photoImageId && (
              <GuestPhoto
                photoImageId={photoImageId}
                className="w-[20mm] rounded-[2mm] border border-input"
              />
            )}
          </div>
          <dl className="grid grid-cols-2 gap-x-[5mm] gap-y-[2mm]">
            {facts.map(
              ({ label, value, detail }) =>
                value && (
                  <div key={label}>
                    <dt className="text-[8pt] text-muted-foreground">{label}</dt>
                    <dd className="line-clamp-2 text-[9.5pt] leading-snug font-medium">
                      {value}
                      {detail && <span className="block">{detail}</span>}
                    </dd>
                  </div>
                ),
            )}
          </dl>
        </div>
      </div>

      <div className="flex flex-col items-center justify-between border-l-2 border-dashed border-input px-[5mm] py-[5mm] text-center">
        <div className="w-[42mm]">
          <QrCode text={ticket.code ?? ""} label={texts.qrLabel} />
        </div>
        <p>
          <span className="block text-[8pt] text-muted-foreground">{texts.code}</span>
          <span className="font-mono text-[11pt] font-semibold">{ticket.code}</span>
        </p>
        <p className="flex items-center gap-[1mm] text-[7pt] text-muted-foreground">
          <LogoMark className="size-[4mm]" />
          occasio
        </p>
      </div>
    </article>
  );
}

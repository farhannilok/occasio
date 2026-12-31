import type { StaffRegistration } from "@occasio/contracts";
import { fillMessage, formatNumber, getMessages, type Locale } from "@occasio/i18n";
import { Card } from "@occasio/ui";
import { GoodiesList } from "@/event/goodies-list";
import { chooseText } from "@/locale/choose-text";

interface RegisteredPeopleProps {
  tickets: StaffRegistration["tickets"];
  locale: Locale;
}

/** Everyone who comes on this registration, with their ticket and goodies. */
export function RegisteredPeople({ tickets, locale }: RegisteredPeopleProps) {
  const messages = getMessages(locale);
  return (
    <Card className="grid gap-4">
      <h2 className="text-lg font-semibold">
        {fillMessage(messages.registration.ticketCount, {
          count: formatNumber(tickets.length, locale),
        })}
      </h2>
      <ol className="grid gap-3">
        {tickets.map((ticket, index) => (
          <li key={ticket.id} className="flex gap-3 rounded-lg border p-4">
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-content-center rounded-full bg-secondary text-sm font-medium text-secondary-foreground"
            >
              {formatNumber(index + 1, locale)}
            </span>
            <div className="min-w-0">
              <p className="flex flex-wrap items-center gap-x-2 font-medium wrap-anywhere">
                {ticket.attendeeName}
                {ticket.isForGuest && (
                  <span className="rounded-full border px-2 py-0.5 text-xs font-normal text-muted-foreground">
                    {messages.guestList.mainGuest}
                  </span>
                )}
              </p>
              <p className="text-sm text-muted-foreground">
                {chooseText(locale, ticket.ticketType.nameBn, ticket.ticketType.nameEn)}
              </p>
              <GoodiesList goodies={ticket.goodies} size={ticket.size} locale={locale} />
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}

import type { EventWithTickets } from "@occasio/contracts";
import { formatNumber, formatTaka, getMessages, type Locale } from "@occasio/i18n";
import { Card } from "@occasio/ui";
import { ChevronDown, Gift, Plus } from "lucide-react";
import type { ReactNode } from "react";
import { GoodiesList } from "@/event/goodies-list";
import { chooseText } from "@/locale/choose-text";
import { TicketTypeForm } from "./ticket-type-form";

export function TicketTypesPanel({ event, locale }: { event: EventWithTickets; locale: Locale }) {
  const messages = getMessages(locale);
  const { ticketTypes } = event;

  return (
    <Card className="grid gap-4">
      <h2 className="text-lg font-semibold">{messages.event.tickets}</h2>
      {ticketTypes.map((ticketType) => (
        <Foldable
          key={ticketType.id}
          summary={
            <>
              <span className="mr-auto">
                <span className="font-medium">
                  {chooseText(locale, ticketType.nameBn, ticketType.nameEn)}
                </span>
                <span className="block text-sm text-muted-foreground">
                  {messages.staff.capacity}: {formatNumber(ticketType.capacity, locale)}
                  {!ticketType.isActive && ` · ${messages.staff.ticketSwitchedOff}`}
                </span>
                {ticketType.goodies.length > 0 ? (
                  <GoodiesList goodies={ticketType.goodies} locale={locale} />
                ) : (
                  <span className="mt-1 flex items-center gap-1.5 text-sm text-primary">
                    <Gift aria-hidden="true" className="size-3.5" />
                    {messages.staff.addGoody}
                  </span>
                )}
              </span>
              <span className="font-semibold text-primary">
                {formatTaka(ticketType.pricePaisa, locale)}
              </span>
              <ChevronDown
                aria-hidden="true"
                className="size-4 transition-transform group-open:rotate-180"
              />
            </>
          }
        >
          <TicketTypeForm eventId={event.id} ticketType={ticketType} />
        </Foldable>
      ))}
      <Foldable
        // Closes and empties the form once the new ticket is in the list above.
        key={ticketTypes.length}
        summary={
          <>
            <Plus aria-hidden="true" className="size-4" />
            <span className="font-medium">{messages.staff.addTicket}</span>
          </>
        }
      >
        <TicketTypeForm eventId={event.id} />
      </Foldable>
    </Card>
  );
}

function Foldable({ summary, children }: { summary: ReactNode; children: ReactNode }) {
  return (
    <details className="group rounded-lg border">
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 [&::-webkit-details-marker]:hidden">
        {summary}
      </summary>
      <div className="border-t p-4">{children}</div>
    </details>
  );
}

import type { Ticket } from "@occasio/contracts";
import { asc, eq, inArray } from "drizzle-orm";
import type { Transaction } from "@/database/database.js";
import { tickets, ticketTypes } from "@/database/schema.js";

/** The tickets of each registration, in the order in which the guest entered the names. */
export async function readTickets(
  transaction: Transaction,
  registrationIds: string[],
): Promise<Map<string, Ticket[]>> {
  const rows = await transaction
    .select({
      registrationId: tickets.registrationId,
      ticket: {
        id: tickets.id,
        attendeeName: tickets.attendeeName,
        isForGuest: tickets.isForGuest,
        pricePaisa: tickets.pricePaisa,
        goodies: tickets.goodies,
        size: tickets.size,
        code: tickets.code,
      },
      ticketType: {
        id: ticketTypes.id,
        nameBn: ticketTypes.nameBn,
        nameEn: ticketTypes.nameEn,
      },
    })
    .from(tickets)
    .innerJoin(ticketTypes, eq(ticketTypes.id, tickets.ticketTypeId))
    .where(inArray(tickets.registrationId, registrationIds))
    .orderBy(asc(tickets.position));

  const byRegistration = new Map<string, Ticket[]>();
  for (const { registrationId, ticket, ticketType } of rows) {
    const found = byRegistration.get(registrationId) ?? [];
    byRegistration.set(registrationId, [...found, { ...ticket, ticketType }]);
  }
  return byRegistration;
}

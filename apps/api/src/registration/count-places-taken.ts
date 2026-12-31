import { and, eq, gt, inArray, ne, or } from "drizzle-orm";
import type { PgColumn } from "drizzle-orm/pg-core";
import type { Transaction } from "@/database/database.js";
import { registrations, tickets } from "@/database/schema.js";

interface PlacesTaken {
  ticketTypeId: string | PgColumn;
  now: Date;
  /** Leaves out a registration that is about to be changed. */
  exceptRegistrationId?: string;
}

/** A place is taken by everyone who has paid, and for a short while by those still paying. */
export function countPlacesTaken(
  transaction: Transaction,
  { ticketTypeId, now, exceptRegistrationId }: PlacesTaken,
) {
  const holdingPlaces = transaction
    .select({ id: registrations.id })
    .from(registrations)
    .where(
      and(
        or(eq(registrations.status, "confirmed"), gt(registrations.reservedUntil, now)),
        exceptRegistrationId ? ne(registrations.id, exceptRegistrationId) : undefined,
      ),
    );
  return transaction.$count(
    tickets,
    and(eq(tickets.ticketTypeId, ticketTypeId), inArray(tickets.registrationId, holdingPlaces)),
  );
}

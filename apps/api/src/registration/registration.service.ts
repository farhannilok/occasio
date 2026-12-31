import { Inject, Injectable } from "@nestjs/common";
import {
  asksForSize,
  MAX_TICKETS_PER_GUEST,
  type Register,
  type Registration,
  type Ticket,
} from "@occasio/contracts";
import { and, asc, desc, eq, inArray, isNull, type SQL } from "drizzle-orm";
import { Database, type Transaction } from "@/database/database.js";
import {
  events,
  guests,
  payments,
  registrations,
  tickets,
  ticketTypes,
} from "@/database/schema.js";
import { ApiException } from "@/errors/api-exception.js";
import { confirmRegistration } from "./confirm-registration.js";
import { countPlacesTaken } from "./count-places-taken.js";

const RESERVATION_MINUTES = 15;

/** The guest behind a request. */
export interface GuestActor {
  organizationId: string;
  guestId: string;
}

type TicketTypeRow = typeof ticketTypes.$inferSelect;

@Injectable()
export class RegistrationService {
  constructor(@Inject(Database) private readonly database: Database) {}

  /**
   * Keeps places for the guest and their company while they pay. Registering again before
   * paying replaces the earlier choice. Registering again after paying adds more tickets.
   */
  async register(actor: GuestActor, eventSlug: string, input: Register): Promise<Registration> {
    const { organizationId, guestId } = actor;
    const registrationId = await this.database.forOrganization(
      organizationId,
      async (transaction) => {
        // One request at a time per guest, however fast they press the button.
        await transaction.select().from(guests).where(eq(guests.id, guestId)).for("update");

        const [event] = await transaction
          .select()
          .from(events)
          .where(and(eq(events.slug, eventSlug), eq(events.status, "published")));
        if (!event) throw new ApiException("NOT_FOUND");
        const chosenTypes = await lockTicketTypes(transaction, event.id, input);

        // Read after the waiting above, so nobody slips in after the deadline.
        const now = new Date();
        if (now >= event.registrationClosesAt) throw new ApiException("REGISTRATION_CLOSED");

        const isOwn = and(eq(registrations.eventId, event.id), eq(registrations.guestId, guestId));
        const [unpaid] = await transaction
          .select({ id: registrations.id })
          .from(registrations)
          .where(and(isOwn, eq(registrations.status, "pending")))
          .for("update");

        await refuseTooManyTickets(transaction, isOwn, input.tickets.length);
        for (const ticketType of chosenTypes.values()) {
          const wanted = input.tickets.filter((ticket) => ticket.ticketTypeId === ticketType.id);
          const taken = await countPlacesTaken(transaction, {
            ticketTypeId: ticketType.id,
            now,
            exceptRegistrationId: unpaid?.id,
          });
          if (taken + wanted.length > ticketType.capacity) throw new ApiException("SOLD_OUT");
        }

        if (unpaid) await discardChoice(transaction, unpaid.id, now);
        const newTickets = input.tickets.map((ticket, position) =>
          prepareTicket(ticket, position, chosenTypes),
        );
        const amountPaisa = newTickets.reduce((total, ticket) => total + ticket.pricePaisa, 0);
        const values = {
          organizationId,
          eventId: event.id,
          guestId,
          amountPaisa,
          status: "pending" as const,
          reservedUntil: new Date(now.getTime() + RESERVATION_MINUTES * 60_000),
        };
        const [registration] = unpaid
          ? await transaction
              .update(registrations)
              .set(values)
              .where(eq(registrations.id, unpaid.id))
              .returning({ id: registrations.id })
          : await transaction
              .insert(registrations)
              .values(values)
              .returning({ id: registrations.id });
        if (!registration) throw new Error("The registration was not saved");

        await transaction.insert(tickets).values(
          newTickets.map((ticket) => ({
            ...ticket,
            organizationId,
            eventId: event.id,
            registrationId: registration.id,
          })),
        );
        if (amountPaisa === 0) await confirmRegistration(transaction, registration.id);

        // The first name a guest gives becomes the name on their profile.
        await transaction
          .update(guests)
          .set({ name: input.tickets[0]?.attendeeName })
          .where(and(eq(guests.id, guestId), isNull(guests.name)));
        return registration.id;
      },
    );
    return this.findOwn(actor, registrationId);
  }

  listOwn(actor: GuestActor): Promise<Registration[]> {
    return this.select(actor);
  }

  async findOwn(actor: GuestActor, registrationId: string): Promise<Registration> {
    const [registration] = await this.select(actor, eq(registrations.id, registrationId));
    if (!registration) throw new ApiException("NOT_FOUND");
    return registration;
  }

  /** Always limited to the guest's own registrations. */
  private select(
    { organizationId, guestId }: GuestActor,
    condition?: SQL,
  ): Promise<Registration[]> {
    return this.database.forOrganization(organizationId, async (transaction) => {
      const rows = await transaction
        .select({
          id: registrations.id,
          status: registrations.status,
          amountPaisa: registrations.amountPaisa,
          reservedUntil: registrations.reservedUntil,
          event: {
            slug: events.slug,
            titleBn: events.titleBn,
            titleEn: events.titleEn,
            venueBn: events.venueBn,
            venueEn: events.venueEn,
            startsAt: events.startsAt,
          },
        })
        .from(registrations)
        .innerJoin(events, eq(events.id, registrations.eventId))
        .where(and(eq(registrations.guestId, guestId), condition))
        .orderBy(desc(events.startsAt), desc(registrations.createdAt));

      const ticketsByRegistration = await readTickets(
        transaction,
        rows.map((row) => row.id),
      );
      const serverNow = new Date().toISOString();
      return rows.map(({ event, reservedUntil, ...registration }) => ({
        ...registration,
        reservedUntil: reservedUntil.toISOString(),
        event: { ...event, startsAt: event.startsAt.toISOString() },
        tickets: ticketsByRegistration.get(registration.id) ?? [],
        serverNow,
      }));
    });
  }
}

/**
 * Finds the chosen ticket types and makes everyone else who wants them wait in line for a
 * moment. Otherwise two people could both see one place left, and both get it.
 */
async function lockTicketTypes(
  transaction: Transaction,
  eventId: string,
  input: Register,
): Promise<Map<string, TicketTypeRow>> {
  const chosenIds = [...new Set(input.tickets.map((ticket) => ticket.ticketTypeId))];
  const rows = await transaction
    .select()
    .from(ticketTypes)
    .where(
      and(
        inArray(ticketTypes.id, chosenIds),
        eq(ticketTypes.eventId, eventId),
        eq(ticketTypes.isActive, true),
      ),
    )
    // Always in the same order, so two requests can never wait for each other forever.
    .orderBy(asc(ticketTypes.id))
    .for("update");
  if (rows.length !== chosenIds.length) throw new ApiException("NOT_FOUND");
  return new Map(rows.map((row) => [row.id, row]));
}

/** Price and goodies come from our own records, never from the browser. */
function prepareTicket(
  { ticketTypeId, attendeeName, size }: Register["tickets"][number],
  position: number,
  chosenTypes: Map<string, TicketTypeRow>,
) {
  const ticketType = chosenTypes.get(ticketTypeId);
  if (!ticketType) throw new ApiException("NOT_FOUND");
  const { pricePaisa, goodies } = ticketType;
  const needsSize = asksForSize(ticketType);
  if (needsSize && !size) throw new ApiException("VALIDATION_FAILED");
  return {
    ticketTypeId,
    attendeeName,
    position,
    pricePaisa,
    goodies,
    size: needsSize ? size : null,
  };
}

/** Counts the tickets the guest already has for this event. */
async function refuseTooManyTickets(
  transaction: Transaction,
  isOwn: SQL | undefined,
  wanted: number,
): Promise<void> {
  const confirmed = transaction
    .select({ id: registrations.id })
    .from(registrations)
    .where(and(isOwn, eq(registrations.status, "confirmed")));
  const owned = await transaction.$count(tickets, inArray(tickets.registrationId, confirmed));
  if (owned + wanted > MAX_TICKETS_PER_GUEST) throw new ApiException("TICKET_LIMIT_REACHED");
}

/** Removes the tickets of an unpaid choice, and the payments that were started for it. */
async function discardChoice(
  transaction: Transaction,
  registrationId: string,
  now: Date,
): Promise<void> {
  await transaction.delete(tickets).where(eq(tickets.registrationId, registrationId));
  await transaction
    .update(payments)
    .set({ status: "failed", finishedAt: now })
    .where(and(eq(payments.registrationId, registrationId), eq(payments.status, "started")));
}

async function readTickets(
  transaction: Transaction,
  registrationIds: string[],
): Promise<Map<string, Ticket[]>> {
  const rows = await transaction
    .select({
      registrationId: tickets.registrationId,
      ticket: {
        id: tickets.id,
        attendeeName: tickets.attendeeName,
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

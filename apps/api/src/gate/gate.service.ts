import { Inject, Injectable } from "@nestjs/common";
import type { FindTicket, GateCounts, GateTicket } from "@occasio/contracts";
import { and, eq, isNotNull, type SQL, sql } from "drizzle-orm";
import { alias } from "drizzle-orm/pg-core";
import { type Actor, recordActivity } from "@/activity/activity-log.js";
import { Database, type Transaction } from "@/database/database.js";
import {
  events,
  guests,
  registrations,
  staffMembers,
  tickets,
  ticketTypes,
} from "@/database/schema.js";
import { ApiException } from "@/errors/api-exception.js";
import { GuestPhotoService } from "@/guest/guest-photo.service.js";

/** Letting people in and handing out goodies. A ticket without a code was never paid for. */
@Injectable()
export class GateService {
  constructor(
    @Inject(Database) private readonly database: Database,
    @Inject(GuestPhotoService) private readonly guestPhotoService: GuestPhotoService,
  ) {}

  async count(organizationId: string, eventId: string): Promise<GateCounts> {
    return this.database.forOrganization(organizationId, async (transaction) => {
      const [event] = await transaction
        .select({ id: events.id })
        .from(events)
        .where(eq(events.id, eventId));
      if (!event) throw new ApiException("NOT_FOUND");
      const [counts] = await transaction
        .select({
          entered: sql<number>`count(${tickets.enteredAt})::int`,
          total: sql<number>`count(*)::int`,
        })
        .from(tickets)
        .where(and(eq(tickets.eventId, eventId), isNotNull(tickets.code)));
      return counts ?? { entered: 0, total: 0 };
    });
  }

  async find(organizationId: string, { eventId, code }: FindTicket): Promise<GateTicket> {
    return this.database.forOrganization(organizationId, async (transaction) => {
      const [found] = await transaction
        .select({ id: tickets.id, eventId: tickets.eventId })
        .from(tickets)
        .where(eq(tickets.code, code));
      if (!found) throw new ApiException("TICKET_UNKNOWN");
      if (found.eventId !== eventId) throw new ApiException("TICKET_FOR_OTHER_EVENT");
      return readGateTicket(transaction, found.id);
    });
  }

  async enter(actor: Actor, ticketId: string, attemptId: string): Promise<GateTicket> {
    return this.change(actor, ticketId, async (transaction, ticket) => {
      // The answer to the first try got lost on its way.
      if (ticket.entryAttemptId === attemptId) return;
      if (ticket.enteredAt) throw new ApiException("ALREADY_ENTERED");
      await transaction
        .update(tickets)
        .set({ enteredAt: new Date(), enteredBy: actor.staffId, entryAttemptId: attemptId })
        .where(eq(tickets.id, ticketId));
      await recordActivity(transaction, actor, "ticket.entered", ticketId);
    });
  }

  /** For a mistake, such as pressing the button before looking at the photo. */
  async undoEntry(actor: Actor, ticketId: string): Promise<GateTicket> {
    return this.change(actor, ticketId, async (transaction, ticket) => {
      if (!ticket.enteredAt) return;
      await transaction
        .update(tickets)
        .set({ enteredAt: null, enteredBy: null, entryAttemptId: null })
        .where(eq(tickets.id, ticketId));
      await recordActivity(transaction, actor, "ticket.entry_undone", ticketId);
    });
  }

  async giveGoodies(actor: Actor, ticketId: string, attemptId: string): Promise<GateTicket> {
    return this.change(actor, ticketId, async (transaction, ticket) => {
      if (ticket.goodiesAttemptId === attemptId) return;
      if (ticket.goodiesGivenAt) throw new ApiException("GOODIES_ALREADY_GIVEN");
      if (ticket.goodies.length === 0) throw new ApiException("VALIDATION_FAILED");
      await transaction
        .update(tickets)
        .set({
          goodiesGivenAt: new Date(),
          goodiesGivenBy: actor.staffId,
          goodiesAttemptId: attemptId,
        })
        .where(eq(tickets.id, ticketId));
      await recordActivity(transaction, actor, "ticket.goodies_given", ticketId);
    });
  }

  async undoGoodies(actor: Actor, ticketId: string): Promise<GateTicket> {
    return this.change(actor, ticketId, async (transaction, ticket) => {
      if (!ticket.goodiesGivenAt) return;
      await transaction
        .update(tickets)
        .set({ goodiesGivenAt: null, goodiesGivenBy: null, goodiesAttemptId: null })
        .where(eq(tickets.id, ticketId));
      await recordActivity(transaction, actor, "ticket.goodies_undone", ticketId);
    });
  }

  async readPhoto(organizationId: string, ticketId: string): Promise<Uint8Array> {
    const ticket = await this.database.forOrganization(organizationId, (transaction) =>
      readGateTicket(transaction, ticketId),
    );
    return this.guestPhotoService.read(organizationId, ticket);
  }

  /** Locks the ticket first, so two gates can never let in two people with one ticket. */
  private change(
    { organizationId }: Actor,
    ticketId: string,
    work: (transaction: Transaction, ticket: typeof tickets.$inferSelect) => Promise<void>,
  ): Promise<GateTicket> {
    return this.database.forOrganization(organizationId, async (transaction) => {
      const [ticket] = await transaction
        .select()
        .from(tickets)
        .where(isPaid(ticketId))
        .for("update");
      if (!ticket) throw new ApiException("TICKET_UNKNOWN");
      await work(transaction, ticket);
      return readGateTicket(transaction, ticketId);
    });
  }
}

const isPaid = (ticketId: string): SQL | undefined =>
  and(eq(tickets.id, ticketId), isNotNull(tickets.code));

async function readGateTicket(transaction: Transaction, ticketId: string): Promise<GateTicket> {
  const doorkeeper = alias(staffMembers, "doorkeeper");
  const giver = alias(staffMembers, "giver");
  const [row] = await transaction
    .select({
      ticket: {
        id: tickets.id,
        attendeeName: tickets.attendeeName,
        isForGuest: tickets.isForGuest,
        goodies: tickets.goodies,
        size: tickets.size,
      },
      ticketType: { nameBn: ticketTypes.nameBn, nameEn: ticketTypes.nameEn },
      photoImageId: guests.photoImageId,
      enteredAt: tickets.enteredAt,
      enteredBy: doorkeeper.name,
      goodiesGivenAt: tickets.goodiesGivenAt,
      goodiesGivenBy: giver.name,
    })
    .from(tickets)
    .innerJoin(ticketTypes, eq(ticketTypes.id, tickets.ticketTypeId))
    .innerJoin(registrations, eq(registrations.id, tickets.registrationId))
    .innerJoin(guests, eq(guests.id, registrations.guestId))
    .leftJoin(doorkeeper, eq(doorkeeper.id, tickets.enteredBy))
    .leftJoin(giver, eq(giver.id, tickets.goodiesGivenBy))
    .where(isPaid(ticketId));
  if (!row) throw new ApiException("TICKET_UNKNOWN");

  return {
    ...row.ticket,
    ticketType: row.ticketType,
    // The photo shows the guest, not the people they bring along.
    photoImageId: row.ticket.isForGuest ? row.photoImageId : null,
    entered: describeDone(row.enteredAt, row.enteredBy),
    goodiesGiven: describeDone(row.goodiesGivenAt, row.goodiesGivenBy),
  };
}

function describeDone(at: Date | null, by: string | null): GateTicket["entered"] {
  return at && { at: at.toISOString(), by: by ?? "" };
}

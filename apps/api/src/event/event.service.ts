import { Inject, Injectable } from "@nestjs/common";
import type {
  CreateEvent,
  Event,
  EventDetails,
  EventWithTickets,
  RequestedDetails,
  SetEventStatus,
  SetRegistrationDeadline,
  TicketType,
  TicketTypeDetails,
} from "@occasio/contracts";
import { and, asc, eq, type SQL, sql } from "drizzle-orm";
import { type Actor, recordActivity } from "@/activity/activity-log.js";
import { Database, type Transaction } from "@/database/database.js";
import { isCheckViolation, isUniqueViolation } from "@/database/database-errors.js";
import { events, ticketTypes } from "@/database/schema.js";
import { ApiException } from "@/errors/api-exception.js";
import { countPlacesTaken } from "@/registration/count-places-taken.js";

@Injectable()
export class EventService {
  constructor(@Inject(Database) private readonly database: Database) {}

  /** For visitors: drafts stay hidden. The next event comes first, and past ones come last. */
  async listPublished(organizationId: string): Promise<Event[]> {
    const isOver = sql`${events.endsAt} < now()`;
    const timeFromNow = sql`abs(extract(epoch from ${events.startsAt} - now()))`;
    return this.list(organizationId, [isOver, timeFromNow], eq(events.status, "published"));
  }

  /** For visitors: drafts stay hidden, and so do tickets that are switched off. */
  async findPublished(organizationId: string, slug: string): Promise<EventWithTickets> {
    return this.findOne(
      organizationId,
      and(eq(events.slug, slug), eq(events.status, "published")),
      eq(ticketTypes.isActive, true),
    );
  }

  /** For staff: everything, including drafts. */
  async listAll(organizationId: string): Promise<Event[]> {
    return this.list(organizationId, [asc(events.startsAt)]);
  }

  async findById(organizationId: string, eventId: string): Promise<EventWithTickets> {
    return this.findOne(organizationId, eq(events.id, eventId));
  }

  async create(actor: Actor, input: CreateEvent): Promise<Event> {
    const registrationClosesAt = new Date(input.registrationClosesAt);
    return this.saveEvent(actor, "event.created", async (transaction) => {
      const [event] = await transaction
        .insert(events)
        .values({
          ...toColumns(input),
          organizationId: actor.organizationId,
          registrationClosesAt,
        })
        .returning();
      return event;
    });
  }

  async update(actor: Actor, eventId: string, input: EventDetails): Promise<Event> {
    return this.saveEvent(actor, "event.updated", async (transaction) => {
      const [event] = await transaction
        .update(events)
        .set(toColumns(input))
        .where(eq(events.id, eventId))
        .returning();
      return event;
    });
  }

  async setStatus(actor: Actor, eventId: string, { status }: SetEventStatus): Promise<void> {
    await this.database.forOrganization(actor.organizationId, async (transaction) => {
      if (status === "published") {
        const activeTickets = and(eq(ticketTypes.eventId, eventId), eq(ticketTypes.isActive, true));
        if ((await transaction.$count(ticketTypes, activeTickets)) === 0) {
          throw new ApiException("EVENT_NEEDS_TICKET");
        }
      }
      const changed = await transaction
        .update(events)
        .set({ status })
        .where(eq(events.id, eventId))
        .returning({ id: events.id });
      if (changed.length === 0) throw new ApiException("NOT_FOUND");
      await recordActivity(transaction, actor, "event.status_changed", eventId, { status });
    });
  }

  async setRegistrationDeadline(
    actor: Actor,
    eventId: string,
    { closesAt }: SetRegistrationDeadline,
  ): Promise<void> {
    await this.database.forOrganization(actor.organizationId, async (transaction) => {
      // "for update" makes a second person changing the same event wait for their turn,
      // so the log always shows the true previous time.
      const [event] = await transaction
        .select()
        .from(events)
        .where(eq(events.id, eventId))
        .for("update");
      if (!event) throw new ApiException("NOT_FOUND");

      const registrationClosesAt = closesAt ? new Date(closesAt) : new Date();
      if (registrationClosesAt > event.endsAt) throw new ApiException("VALIDATION_FAILED");
      await transaction.update(events).set({ registrationClosesAt }).where(eq(events.id, eventId));
      await recordActivity(transaction, actor, "event.deadline_changed", eventId, {
        from: event.registrationClosesAt,
        to: registrationClosesAt,
      });
    });
  }

  /** What guests are asked about themselves when they register. */
  async setRequestedDetails(
    actor: Actor,
    eventId: string,
    requestedDetails: RequestedDetails,
  ): Promise<void> {
    await this.database.forOrganization(actor.organizationId, async (transaction) => {
      const changed = await transaction
        .update(events)
        .set({ requestedDetails })
        .where(eq(events.id, eventId))
        .returning({ id: events.id });
      if (changed.length === 0) throw new ApiException("NOT_FOUND");
      await recordActivity(
        transaction,
        actor,
        "event.requested_details_changed",
        eventId,
        requestedDetails,
      );
    });
  }

  async addTicketType(
    actor: Actor,
    eventId: string,
    input: TicketTypeDetails,
  ): Promise<TicketType> {
    const { organizationId } = actor;
    return this.database.forOrganization(organizationId, async (transaction) => {
      const [event] = await transaction
        .select({ id: events.id })
        .from(events)
        .where(eq(events.id, eventId));
      if (!event) throw new ApiException("NOT_FOUND");

      const [ticketType] = await transaction
        .insert(ticketTypes)
        .values({ ...input, organizationId, eventId })
        .returning();
      if (!ticketType) throw new Error("The ticket type was not saved");
      await recordActivity(transaction, actor, "ticket_type.created", ticketType.id, input);
      return toTicketType(ticketType);
    });
  }

  async updateTicketType(
    actor: Actor,
    ticketTypeId: string,
    input: TicketTypeDetails,
  ): Promise<TicketType> {
    return this.database.forOrganization(actor.organizationId, async (transaction) => {
      const [ticketType] = await transaction
        .update(ticketTypes)
        .set(input)
        .where(eq(ticketTypes.id, ticketTypeId))
        .returning();
      if (!ticketType) throw new ApiException("NOT_FOUND");
      await recordActivity(transaction, actor, "ticket_type.updated", ticketTypeId, input);
      return toTicketType(ticketType);
    });
  }

  private async list(organizationId: string, order: SQL[], condition?: SQL): Promise<Event[]> {
    const rows = await this.database.forOrganization(organizationId, (transaction) =>
      transaction
        .select()
        .from(events)
        .where(condition)
        .orderBy(...order),
    );
    return rows.map(toEvent);
  }

  private async findOne(
    organizationId: string,
    eventCondition: SQL | undefined,
    ticketCondition?: SQL,
  ): Promise<EventWithTickets> {
    return this.database.forOrganization(organizationId, async (transaction) => {
      const [event] = await transaction.select().from(events).where(eventCondition);
      if (!event) throw new ApiException("NOT_FOUND");

      const now = new Date();
      const placesTaken = countPlacesTaken(transaction, { ticketTypeId: ticketTypes.id, now });
      const tickets = await transaction
        .select({ ticketType: ticketTypes, placesTaken })
        .from(ticketTypes)
        .where(and(eq(ticketTypes.eventId, event.id), ticketCondition))
        .orderBy(asc(ticketTypes.createdAt));
      return {
        ...toEvent(event),
        ticketTypes: tickets.map(({ ticketType, placesTaken }) => ({
          ...toTicketType(ticketType),
          isSoldOut: placesTaken >= ticketType.capacity,
        })),
        serverNow: now.toISOString(),
      };
    });
  }

  /** Runs a save, records it, and turns refusals by the database into clear answers. */
  private async saveEvent(
    actor: Actor,
    action: "event.created" | "event.updated",
    save: (transaction: Transaction) => Promise<EventRow | undefined>,
  ): Promise<Event> {
    try {
      return await this.database.forOrganization(actor.organizationId, async (transaction) => {
        const event = await save(transaction);
        if (!event) throw new ApiException("NOT_FOUND");
        await recordActivity(transaction, actor, action, event.id);
        return toEvent(event);
      });
    } catch (error) {
      if (isUniqueViolation(error)) throw new ApiException("SLUG_TAKEN");
      if (isCheckViolation(error)) throw new ApiException("VALIDATION_FAILED");
      throw error;
    }
  }
}

type EventRow = typeof events.$inferSelect;

function toColumns(input: EventDetails) {
  return { ...input, startsAt: new Date(input.startsAt), endsAt: new Date(input.endsAt) };
}

function toEvent({ organizationId, createdAt, ...event }: EventRow): Event {
  return {
    ...event,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt.toISOString(),
    registrationClosesAt: event.registrationClosesAt.toISOString(),
  };
}

function toTicketType({
  organizationId,
  eventId,
  createdAt,
  ...ticketType
}: typeof ticketTypes.$inferSelect): TicketType {
  return ticketType;
}

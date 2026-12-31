import { Inject, Injectable } from "@nestjs/common";
import type { Register, Registration } from "@occasio/contracts";
import { and, desc, eq, isNull, ne, type SQL } from "drizzle-orm";
import { Database } from "@/database/database.js";
import { events, guests, payments, registrations, ticketTypes } from "@/database/schema.js";
import { ApiException } from "@/errors/api-exception.js";
import { holdsPlace } from "./holds-place.js";
import { createTicketCode } from "./ticket-code.js";

const RESERVATION_MINUTES = 15;

/** The guest behind a request. */
export interface GuestActor {
  organizationId: string;
  guestId: string;
}

@Injectable()
export class RegistrationService {
  constructor(@Inject(Database) private readonly database: Database) {}

  /**
   * Keeps a place for the guest while they pay. Someone who did not pay in time, or wants
   * another ticket, simply registers again. A free ticket is confirmed at once.
   */
  async register(
    { organizationId, guestId }: GuestActor,
    eventSlug: string,
    { ticketTypeId, attendeeName }: Register,
  ): Promise<Registration> {
    const registrationId = await this.database.forOrganization(
      organizationId,
      async (transaction) => {
        const [event] = await transaction
          .select()
          .from(events)
          .where(and(eq(events.slug, eventSlug), eq(events.status, "published")));
        if (!event) throw new ApiException("NOT_FOUND");

        // "for update" makes everyone who wants this ticket wait in line for a moment.
        // Otherwise two people could both see one place left, and both get it.
        const [ticketType] = await transaction
          .select()
          .from(ticketTypes)
          .where(
            and(
              eq(ticketTypes.id, ticketTypeId),
              eq(ticketTypes.eventId, event.id),
              eq(ticketTypes.isActive, true),
            ),
          )
          .for("update");
        if (!ticketType) throw new ApiException("NOT_FOUND");

        // Read after the wait above, so nobody slips in after the deadline.
        const now = new Date();
        if (now >= event.registrationClosesAt) throw new ApiException("REGISTRATION_CLOSED");

        const placesTaken = await transaction.$count(
          registrations,
          and(
            eq(registrations.ticketTypeId, ticketTypeId),
            ne(registrations.guestId, guestId),
            holdsPlace(now),
          ),
        );
        if (placesTaken >= ticketType.capacity) throw new ApiException("SOLD_OUT");

        const isFree = ticketType.pricePaisa === 0;
        const choice = {
          ticketTypeId,
          attendeeName,
          amountPaisa: ticketType.pricePaisa,
          reservedUntil: new Date(now.getTime() + RESERVATION_MINUTES * 60_000),
          ...(isFree
            ? { status: "confirmed" as const, ticketCode: createTicketCode(), confirmedAt: now }
            : { status: "pending" as const }),
        };
        const [registration] = await transaction
          .insert(registrations)
          .values({ ...choice, organizationId, eventId: event.id, guestId })
          .onConflictDoUpdate({
            target: [registrations.eventId, registrations.guestId],
            set: choice,
            // A place that is already paid for never changes here.
            setWhere: eq(registrations.status, "pending"),
          })
          .returning({ id: registrations.id });
        if (!registration) throw new ApiException("ALREADY_REGISTERED");

        // An unfinished payment was for the earlier choice, perhaps at another price.
        await transaction
          .update(payments)
          .set({ status: "failed", finishedAt: now })
          .where(and(eq(payments.registrationId, registration.id), eq(payments.status, "started")));
        // The first name a guest gives becomes the name on their profile.
        await transaction
          .update(guests)
          .set({ name: attendeeName })
          .where(and(eq(guests.id, guestId), isNull(guests.name)));
        return registration.id;
      },
    );
    return this.findOwn({ organizationId, guestId }, registrationId);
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
  private async select(
    { organizationId, guestId }: GuestActor,
    condition?: SQL,
  ): Promise<Registration[]> {
    const rows = await this.database.forOrganization(organizationId, (transaction) =>
      transaction
        .select({
          id: registrations.id,
          status: registrations.status,
          attendeeName: registrations.attendeeName,
          amountPaisa: registrations.amountPaisa,
          reservedUntil: registrations.reservedUntil,
          ticketCode: registrations.ticketCode,
          event: {
            slug: events.slug,
            titleBn: events.titleBn,
            titleEn: events.titleEn,
            venueBn: events.venueBn,
            venueEn: events.venueEn,
            startsAt: events.startsAt,
          },
          ticketType: {
            nameBn: ticketTypes.nameBn,
            nameEn: ticketTypes.nameEn,
            descriptionBn: ticketTypes.descriptionBn,
            descriptionEn: ticketTypes.descriptionEn,
          },
        })
        .from(registrations)
        .innerJoin(events, eq(events.id, registrations.eventId))
        .innerJoin(ticketTypes, eq(ticketTypes.id, registrations.ticketTypeId))
        .where(and(eq(registrations.guestId, guestId), condition))
        .orderBy(desc(events.startsAt)),
    );
    const serverNow = new Date().toISOString();
    return rows.map(({ event, reservedUntil, ...registration }) => ({
      ...registration,
      reservedUntil: reservedUntil.toISOString(),
      event: { ...event, startsAt: event.startsAt.toISOString() },
      serverNow,
    }));
  }
}

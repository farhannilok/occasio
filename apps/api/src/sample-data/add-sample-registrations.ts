import { randomUUID } from "node:crypto";
import { clothingSizeSchema, type EventWithTickets } from "@occasio/contracts";
import type { Actor } from "@/activity/activity-log.js";
import type { Database } from "@/database/database.js";
import { guests, payments, registrations, tickets } from "@/database/schema.js";
import { createReadableCode } from "@/login/readable-code.js";

const FIRST_NAMES = [
  "Rahim",
  "Nusrat",
  "Arif",
  "Sadia",
  "Imran",
  "Farhana",
  "Mahmud",
  "Tasnim",
  "Sabbir",
  "Jannat",
  "Rakib",
  "Mim",
  "Shakil",
  "Rumana",
  "Nayeem",
  "Lamia",
  "Hasan",
];
const LAST_NAMES = [
  "Uddin",
  "Jahan",
  "Islam",
  "Akter",
  "Chowdhury",
  "Khan",
  "Sultana",
  "Ahmed",
  "Rahman",
  "Haque",
  "Sarkar",
];
/** Most people pay with bKash, so it appears more often. */
const METHODS = ["bkash", "nagad", "bkash", "card", "bkash", "nagad", "rocket"] as const;

const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;
const REGISTRATION_DAYS = 28;

/** Picks from a list in turn, so that running the seed anywhere gives the same people. */
function pick<Item>(items: readonly Item[], index: number): Item {
  const item = items[index % items.length];
  if (item === undefined) throw new Error("Nothing to pick from");
  return item;
}

const nameOf = (index: number) => `${pick(FIRST_NAMES, index)} ${pick(LAST_NAMES, index)}`;

/**
 * Fills an event with invented guests, written straight to the database because the normal
 * way allows neither the past nor hundreds at once. One in nine never paid. After an event,
 * most people were let in.
 */
export async function addSampleRegistrations(
  database: Database,
  { organizationId, staffId }: Actor,
  event: EventWithTickets,
  count: number,
  /** Each guest of an organization needs a phone number of their own. */
  firstNumber: number,
): Promise<void> {
  const startsAt = new Date(event.startsAt).getTime();
  const isOver = startsAt < Date.now();
  const lastMoment = Math.min(Date.now(), new Date(event.registrationClosesAt).getTime());

  const rows = Array.from({ length: count }, (_, index) => {
    const guestId = randomUUID();
    const registrationId = randomUUID();
    const isPaid = index % 9 !== 4;
    // Few at first, and more every day.
    const age = (1 - Math.sqrt((index + 0.5) / count)) * REGISTRATION_DAYS * DAY;
    const createdAt = new Date(lastMoment - age - ((index * 37) % 60) * MINUTE);
    const confirmedAt = new Date(createdAt.getTime() + 3 * MINUTE);
    const hasCome = isPaid && isOver && index % 8 !== 3;
    const arrivedAt = new Date(startsAt + ((index * 7) % 90) * MINUTE);

    const ownTickets = Array.from({ length: 1 + (index % 3) }, (_, position) => {
      const ticketType = pick(event.ticketTypes, index % 4 === 0 ? 1 : 0);
      const needsSize = ticketType.goodies.some((goody) => goody.needsSize);
      const used = hasCome && { enteredAt: arrivedAt, enteredBy: staffId };
      const given = hasCome &&
        ticketType.goodies.length > 0 && { goodiesGivenAt: arrivedAt, goodiesGivenBy: staffId };
      return {
        organizationId,
        eventId: event.id,
        registrationId,
        ticketTypeId: ticketType.id,
        position,
        attendeeName: nameOf(index + position * 40),
        isForGuest: position === 0,
        pricePaisa: ticketType.pricePaisa,
        goodies: ticketType.goodies,
        size: needsSize ? pick(clothingSizeSchema.options, index * 5 + position) : null,
        code: isPaid ? createReadableCode() : null,
        createdAt,
        ...used,
        ...given,
      };
    });
    const amountPaisa = ownTickets.reduce((sum, ticket) => sum + ticket.pricePaisa, 0);

    return {
      guest: {
        id: guestId,
        organizationId,
        // No Bangladeshi network uses 011 any more, so this is never a real person.
        phone: `+88011${String(firstNumber + index).padStart(8, "0")}`,
        name: nameOf(index),
        createdAt,
      },
      registration: {
        id: registrationId,
        organizationId,
        eventId: event.id,
        guestId,
        amountPaisa,
        status: isPaid ? ("confirmed" as const) : ("pending" as const),
        reservedUntil: new Date(createdAt.getTime() + 15 * MINUTE),
        confirmedAt: isPaid ? confirmedAt : null,
        createdAt,
      },
      tickets: ownTickets,
      payment: isPaid && {
        organizationId,
        registrationId,
        method: pick(METHODS, index),
        amountPaisa,
        status: "succeeded" as const,
        isDemo: true,
        createdAt,
        finishedAt: confirmedAt,
      },
    };
  });

  await database.forOrganization(organizationId, async (transaction) => {
    await transaction.insert(guests).values(rows.map((row) => row.guest));
    await transaction.insert(registrations).values(rows.map((row) => row.registration));
    await transaction.insert(tickets).values(rows.flatMap((row) => row.tickets));
    await transaction.insert(payments).values(rows.flatMap((row) => row.payment || []));
  });
}

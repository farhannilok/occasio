import { Inject, Injectable } from "@nestjs/common";
import {
  clothingSizeSchema,
  type EventStatistics,
  type Goody,
  STATISTICS_DAYS,
  type StaffProfile,
} from "@occasio/contracts";
import { and, asc, desc, eq, type SQL, sql } from "drizzle-orm";
import { Database, type Transaction } from "@/database/database.js";
import { events, payments, registrations, tickets, ticketTypes } from "@/database/schema.js";
import { ApiException } from "@/errors/api-exception.js";
import { listDays } from "./list-days.js";

const COUNT = sql<number>`count(*)::int`;

/** A plain sum of integers comes back as text. Whole numbers this size stay exact. */
const sumOf = (column: SQL | typeof tickets.pricePaisa | typeof payments.amountPaisa) =>
  sql<number>`coalesce(sum(${column}), 0)::float8`;

@Injectable()
export class StatisticsService {
  constructor(@Inject(Database) private readonly database: Database) {}

  async read(
    organizationId: string,
    staff: StaffProfile,
    eventId: string,
  ): Promise<EventStatistics> {
    const maySeePayments = staff.permissions.includes("payments.view");
    const showAmount = (amountPaisa: number) => (maySeePayments ? amountPaisa : null);

    return this.database.forOrganization(organizationId, async (transaction) => {
      const [event] = await transaction.select().from(events).where(eq(events.id, eventId));
      if (!event) throw new ApiException("NOT_FOUND");

      const byStatus = await transaction
        .select({ status: registrations.status, count: COUNT })
        .from(registrations)
        .where(eq(registrations.eventId, eventId))
        .groupBy(registrations.status);
      const countOf = (status: "confirmed" | "pending") =>
        byStatus.find((row) => row.status === status)?.count ?? 0;

      const soldByType = await readSoldByType(transaction, eventId);
      const byDay = await readByDay(transaction, eventId);
      // After the event nothing happens any more, so its own last days are shown.
      const lastMoment = new Date(Math.min(Date.now(), event.endsAt.getTime()));

      return {
        registrations: countOf("confirmed"),
        people: soldByType.reduce((sum, type) => sum + type.sold, 0),
        unpaidRegistrations: countOf("pending"),
        incomePaisa: showAmount(soldByType.reduce((sum, type) => sum + type.incomePaisa, 0)),
        days: listDays(lastMoment, STATISTICS_DAYS).map((day) => {
          const found = byDay.get(day);
          return {
            day,
            people: found?.people ?? 0,
            incomePaisa: showAmount(found?.incomePaisa ?? 0),
          };
        }),
        ticketTypes: soldByType.map((type) => ({
          ...type,
          incomePaisa: showAmount(type.incomePaisa),
        })),
        paymentMethods: maySeePayments ? await readPaymentMethods(transaction, eventId) : null,
        goodies: await countGoodies(transaction, eventId),
      };
    });
  }
}

/** The tickets of an event that are paid for. */
const isSold = (eventId: string) =>
  and(eq(tickets.eventId, eventId), eq(registrations.status, "confirmed"));

/** Also lists the ticket types that nobody has taken yet. */
async function readSoldByType(transaction: Transaction, eventId: string) {
  const sold = transaction
    .select({
      ticketTypeId: tickets.ticketTypeId,
      sold: COUNT.as("sold"),
      incomePaisa: sumOf(tickets.pricePaisa).as("income_paisa"),
    })
    .from(tickets)
    .innerJoin(registrations, eq(registrations.id, tickets.registrationId))
    .where(isSold(eventId))
    .groupBy(tickets.ticketTypeId)
    .as("sold");
  return transaction
    .select({
      id: ticketTypes.id,
      nameBn: ticketTypes.nameBn,
      nameEn: ticketTypes.nameEn,
      capacity: ticketTypes.capacity,
      sold: sql<number>`coalesce(${sold.sold}, 0)`,
      incomePaisa: sql<number>`coalesce(${sold.incomePaisa}, 0)`,
    })
    .from(ticketTypes)
    .leftJoin(sold, eq(sold.ticketTypeId, ticketTypes.id))
    .where(eq(ticketTypes.eventId, eventId))
    .orderBy(asc(ticketTypes.createdAt));
}

async function readByDay(transaction: Transaction, eventId: string) {
  const day = sql<string>`to_char(${registrations.confirmedAt} at time zone 'Asia/Dhaka', 'YYYY-MM-DD')`;
  const rows = await transaction
    .select({ day, people: COUNT, incomePaisa: sumOf(tickets.pricePaisa) })
    .from(tickets)
    .innerJoin(registrations, eq(registrations.id, tickets.registrationId))
    .where(isSold(eventId))
    .groupBy(day);
  return new Map(rows.map((row) => [row.day, row]));
}

/** Free registrations have no payment, so they are not in here. */
async function readPaymentMethods(transaction: Transaction, eventId: string) {
  const incomePaisa = sumOf(payments.amountPaisa);
  return transaction
    .select({ method: payments.method, payments: COUNT, incomePaisa })
    .from(payments)
    .innerJoin(registrations, eq(registrations.id, payments.registrationId))
    .where(and(eq(registrations.eventId, eventId), eq(payments.status, "succeeded")))
    .groupBy(payments.method)
    .orderBy(desc(incomePaisa), asc(payments.method));
}

/** Counts what was promised on the tickets, even if the ticket type was changed later. */
async function countGoodies(
  transaction: Transaction,
  eventId: string,
): Promise<EventStatistics["goodies"]> {
  const rows = await transaction
    .select({ goodies: tickets.goodies, size: tickets.size, count: COUNT })
    .from(tickets)
    .innerJoin(registrations, eq(registrations.id, tickets.registrationId))
    .where(isSold(eventId))
    .groupBy(tickets.goodies, tickets.size);

  const found = new Map<string, { goody: Goody; total: number; sizes: Map<string, number> }>();
  for (const { goodies, size, count } of rows) {
    for (const goody of goodies) {
      const key = JSON.stringify([goody.nameBn, goody.nameEn]);
      const entry = found.get(key) ?? { goody, total: 0, sizes: new Map<string, number>() };
      entry.total += count;
      if (goody.needsSize && size) entry.sizes.set(size, (entry.sizes.get(size) ?? 0) + count);
      found.set(key, entry);
    }
  }
  return [...found.values()]
    .sort((first, second) => second.total - first.total)
    .map(({ goody, total, sizes }) => ({
      nameBn: goody.nameBn,
      nameEn: goody.nameEn,
      total,
      // The contract lists the sizes from small to large.
      sizes: clothingSizeSchema.options.flatMap((size) => {
        const count = sizes.get(size);
        return count ? [{ size, count }] : [];
      }),
    }));
}

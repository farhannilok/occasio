import { Inject, Injectable } from "@nestjs/common";
import {
  GUEST_LIST_PAGE_SIZE,
  type GuestList,
  type GuestListQuery,
  type GuestListSort,
  type StaffProfile,
  type StaffRegistration,
  toLatinDigits,
} from "@occasio/contracts";
import { and, desc, eq, inArray, or, type SQL, sql } from "drizzle-orm";
import { Database, type Transaction } from "@/database/database.js";
import { events, guests, payments, registrations, tickets } from "@/database/schema.js";
import { ApiException } from "@/errors/api-exception.js";
import { GuestPhotoService } from "@/guest/guest-photo.service.js";
import { readTickets } from "./read-tickets.js";

const TICKET_COUNT = sql<number>`(
  select count(*)::int from ${tickets} where ${tickets.registrationId} = ${registrations.id}
)`;

const SORT_COLUMNS: Record<GuestListSort, SQL> = {
  // Follows the Bangla alphabet, and does not put small letters after capital ones.
  name: sql`${guests.name} collate "bn-x-icu"`,
  tickets: TICKET_COUNT,
  amount: sql`${registrations.amountPaisa}`,
  registeredOn: sql`${registrations.createdAt}`,
  status: sql`${registrations.status}`,
};

/** The staff member who is looking. */
interface Viewer {
  organizationId: string;
  staff: StaffProfile;
}

/** What staff see of the guests. It only reads, and never changes anything. */
@Injectable()
export class GuestListService {
  constructor(
    @Inject(Database) private readonly database: Database,
    @Inject(GuestPhotoService) private readonly guestPhotoService: GuestPhotoService,
  ) {}

  async list(
    { organizationId, staff }: Viewer,
    { search, eventId, status, sort, direction, page }: GuestListQuery,
  ): Promise<GuestList> {
    const maySeePayments = staff.permissions.includes("payments.view");
    return this.database.forOrganization(organizationId, async (transaction) => {
      const isWanted = and(
        eventId ? eq(registrations.eventId, eventId) : undefined,
        status ? eq(registrations.status, status) : undefined,
        search ? matchesSearch(transaction, search) : undefined,
      );
      const [found] = await transaction
        .select({ total: sql<number>`count(*)::int` })
        .from(registrations)
        .innerJoin(guests, eq(guests.id, registrations.guestId))
        .where(isWanted);
      const rows = await transaction
        .select({
          id: registrations.id,
          event: { titleBn: events.titleBn, titleEn: events.titleEn },
          guestName: guests.name,
          phone: guests.phone,
          status: registrations.status,
          ticketCount: TICKET_COUNT,
          amountPaisa: registrations.amountPaisa,
          createdAt: registrations.createdAt,
        })
        .from(registrations)
        .innerJoin(events, eq(events.id, registrations.eventId))
        .innerJoin(guests, eq(guests.id, registrations.guestId))
        .where(isWanted)
        .orderBy(
          // Even the order of the rows would tell something about the amounts.
          sortBy(sort === "amount" && !maySeePayments ? "registeredOn" : sort, direction),
          // Settles the order of equal rows, so nobody appears on two pages.
          desc(registrations.createdAt),
          desc(registrations.id),
        )
        .limit(GUEST_LIST_PAGE_SIZE)
        .offset((page - 1) * GUEST_LIST_PAGE_SIZE);

      const total = found?.total ?? 0;
      return {
        entries: rows.map((row) => ({
          ...row,
          amountPaisa: maySeePayments ? row.amountPaisa : null,
          createdAt: row.createdAt.toISOString(),
        })),
        total,
        pageCount: Math.ceil(total / GUEST_LIST_PAGE_SIZE),
      };
    });
  }

  async find(
    { organizationId, staff }: Viewer,
    registrationId: string,
  ): Promise<StaffRegistration> {
    const maySeePayments = staff.permissions.includes("payments.view");
    return this.database.forOrganization(organizationId, async (transaction) => {
      const [row] = await transaction
        .select({
          id: registrations.id,
          status: registrations.status,
          amountPaisa: registrations.amountPaisa,
          createdAt: registrations.createdAt,
          confirmedAt: registrations.confirmedAt,
          paymentMethod: payments.method,
          event: { titleBn: events.titleBn, titleEn: events.titleEn },
          guest: {
            name: guests.name,
            phone: guests.phone,
            nickname: guests.nickname,
            contactEmail: guests.contactEmail,
            designation: guests.designation,
            workplace: guests.workplace,
            institute: guests.institute,
            photoImageId: guests.photoImageId,
          },
        })
        .from(registrations)
        .innerJoin(events, eq(events.id, registrations.eventId))
        .innerJoin(guests, eq(guests.id, registrations.guestId))
        .leftJoin(
          payments,
          and(eq(payments.registrationId, registrations.id), eq(payments.status, "succeeded")),
        )
        .where(eq(registrations.id, registrationId));
      if (!row) throw new ApiException("NOT_FOUND");

      const ownTickets = (await readTickets(transaction, [row.id])).get(row.id) ?? [];
      return {
        ...row,
        amountPaisa: maySeePayments ? row.amountPaisa : null,
        paymentMethod: maySeePayments ? row.paymentMethod : null,
        createdAt: row.createdAt.toISOString(),
        confirmedAt: row.confirmedAt?.toISOString() ?? null,
        // Whoever has the code can enter, so it is never sent to staff.
        tickets: ownTickets.map(({ code: _code, pricePaisa: _pricePaisa, ...ticket }) => ticket),
      };
    });
  }

  async readPhoto(viewer: Viewer, registrationId: string): Promise<Uint8Array> {
    const { guest } = await this.find(viewer, registrationId);
    return this.guestPhotoService.read(viewer.organizationId, guest);
  }
}

/** Guests without a name always come last. */
function sortBy(sort: GuestListSort, direction: GuestListQuery["direction"]): SQL {
  return direction === "asc"
    ? sql`${SORT_COLUMNS[sort]} asc nulls last`
    : sql`${SORT_COLUMNS[sort]} desc nulls last`;
}

/** Looks in the guest's name and phone, and in the names of everyone they bring along. */
function matchesSearch(transaction: Transaction, search: string): SQL | undefined {
  const digits = toLatinDigits(search).replace(/[\s()+-]/g, "");
  const withMatchingTicket = transaction
    .select({ id: tickets.registrationId })
    .from(tickets)
    .where(contains(tickets.attendeeName, search));
  return or(
    contains(guests.name, search),
    inArray(registrations.id, withMatchingTicket),
    /^\d+$/.test(digits) ? contains(guests.phone, digits) : undefined,
  );
}

/**
 * Ignores capital letters. Keyboards write some Bangla letters, such as "য়", in two
 * different ways that look the same, so both sides are brought to one form first.
 */
function contains(
  column: typeof guests.name | typeof guests.phone | typeof tickets.attendeeName,
  text: string,
): SQL {
  // These characters have a special meaning in a search, and here they should not.
  const literal = text.normalize("NFC").replace(/[\\%_]/g, "\\$&");
  return sql`normalize(${column}, NFC) ilike ${`%${literal}%`}`;
}

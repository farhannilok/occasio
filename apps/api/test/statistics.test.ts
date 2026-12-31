import type { ClothingSize, EventStatistics, Goody, PaymentMethod } from "@occasio/contracts";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Database } from "@/database/database.js";
import {
  events,
  guests,
  payments,
  registrations,
  tickets,
  ticketTypes,
} from "@/database/schema.js";
import { listDays } from "@/statistics/list-days.js";
import { startApi } from "./start-api.js";
import { createOrganization, logInAs } from "./test-organization.js";
import { TEST_ENV } from "./test-services.js";

const SITE = "figures-school";
const RIVAL = "figures-rival";
const SHIRT: Goody = { nameBn: "টি-শার্ট", nameEn: "T-shirt", needsSize: true };
const MUG: Goody = { nameBn: "মগ", nameEn: "Mug", needsSize: false };

describe("listDays", () => {
  it("starts a new day at midnight in Bangladesh, not in London", () => {
    expect(listDays(new Date("2027-01-01T17:59:59Z"), 2)).toEqual(["2026-12-31", "2027-01-01"]);
    expect(listDays(new Date("2027-01-01T18:00:00Z"), 2)).toEqual(["2027-01-01", "2027-01-02"]);
  });
});

describe("statistics", () => {
  const database = new Database(TEST_ENV);
  let api: Awaited<ReturnType<typeof startApi>>;
  let owner: string;
  let moderator: string;
  let eventId: string;
  let emptyEventId: string;

  beforeAll(async () => {
    const organizationId = await createOrganization(database, SITE);
    await createOrganization(database, RIVAL);
    api = await startApi(4113);
    owner = await logInAs(api, "owner", SITE);
    moderator = await logInAs(api, "moderator", SITE);

    await database.forOrganization(organizationId, async (transaction) => {
      // It is over, so its last day is the last one in the figures.
      const event = {
        organizationId,
        titleBn: "মেলা",
        titleEn: "Fair",
        taglineBn: "",
        taglineEn: "",
        descriptionBn: "",
        descriptionEn: "",
        venueBn: "",
        venueEn: "",
        startsAt: new Date("2026-03-10T04:00:00Z"),
        endsAt: new Date("2026-03-10T12:00:00Z"),
        registrationClosesAt: new Date("2026-03-09T12:00:00Z"),
      };
      const [full, empty] = await transaction
        .insert(events)
        .values([
          { ...event, slug: "full" },
          { ...event, slug: "empty" },
        ])
        .returning();
      if (!full || !empty) throw new Error("The events were not saved");
      eventId = full.id;
      emptyEventId = empty.id;

      const type = {
        organizationId,
        eventId,
        descriptionBn: "",
        descriptionEn: "",
        isActive: true,
      };
      const [general, premium] = await transaction
        .insert(ticketTypes)
        .values([
          {
            ...type,
            nameBn: "সাধারণ",
            nameEn: "General",
            pricePaisa: 50_000,
            capacity: 10,
            createdAt: new Date(0),
          },
          { ...type, nameBn: "বিশেষ", nameEn: "Premium", pricePaisa: 150_000, capacity: 4 },
        ])
        .returning();
      if (!general || !premium) throw new Error("The ticket types were not saved");

      const register = async (
        phone: string,
        confirmedAt: string | null,
        method: PaymentMethod,
        chosen: { ticketType: typeof general; goodies: Goody[]; size?: ClothingSize }[],
      ) => {
        const [guest] = await transaction
          .insert(guests)
          .values({ organizationId, phone })
          .returning();
        if (!guest) throw new Error("The guest was not saved");
        const amountPaisa = chosen.reduce((sum, { ticketType }) => sum + ticketType.pricePaisa, 0);
        const [registration] = await transaction
          .insert(registrations)
          .values({
            organizationId,
            eventId,
            guestId: guest.id,
            amountPaisa,
            status: confirmedAt ? "confirmed" : "pending",
            reservedUntil: new Date(),
            confirmedAt: confirmedAt ? new Date(confirmedAt) : null,
          })
          .returning();
        if (!registration) throw new Error("The registration was not saved");
        const own = { organizationId, registrationId: registration.id };
        await transaction.insert(tickets).values(
          chosen.map(({ ticketType, goodies, size }, position) => ({
            ...own,
            eventId,
            ticketTypeId: ticketType.id,
            position,
            attendeeName: "Someone",
            pricePaisa: ticketType.pricePaisa,
            goodies,
            size,
          })),
        );
        const payment = { ...own, method, amountPaisa, isDemo: true };
        await transaction.insert(payments).values({ ...payment, status: "failed" });
        if (confirmedAt) {
          await transaction.insert(payments).values({ ...payment, status: "succeeded" });
        }
      };

      // 1 AM on 2 March in Bangladesh, and still 1 March in London.
      await register("+8801766000001", "2026-03-01T19:00:00Z", "bkash", [
        { ticketType: premium, goodies: [SHIRT, MUG], size: "XL" },
        { ticketType: premium, goodies: [SHIRT, MUG], size: "4-6" },
      ]);
      await register("+8801766000002", "2026-03-02T05:00:00Z", "nagad", [
        { ticketType: general, goodies: [] },
        { ticketType: premium, goodies: [SHIRT], size: "XL" },
      ]);
      await register("+8801766000003", null, "card", [
        { ticketType: premium, goodies: [SHIRT, MUG], size: "S" },
      ]);
    });
  });
  afterAll(async () => {
    await api.stop();
    await database.onApplicationShutdown();
  });

  const open = (cookie: string, id = eventId, site = SITE) =>
    api.send("GET", `/staff/events/${id}/statistics`, { site, cookie });
  const read = async (cookie: string, id = eventId) =>
    (await (await open(cookie, id)).json()) as EventStatistics;

  it("adds up only what was paid", async () => {
    const statistics = await read(owner);
    expect(statistics).toMatchObject({
      registrations: 2,
      people: 4,
      unpaidRegistrations: 1,
      incomePaisa: 500_000,
      paymentMethods: [
        { method: "bkash", payments: 1, incomePaisa: 300_000 },
        { method: "nagad", payments: 1, incomePaisa: 200_000 },
      ],
    });
    expect(statistics.ticketTypes).toMatchObject([
      { nameEn: "General", capacity: 10, sold: 1, incomePaisa: 50_000 },
      { nameEn: "Premium", capacity: 4, sold: 3, incomePaisa: 450_000 },
    ]);
  });

  it("puts every payment on its day in Bangladesh, and ends with the event", async () => {
    const { days } = await read(owner);
    expect(days).toHaveLength(30);
    expect(days.at(-1)?.day).toBe("2026-03-10");
    expect(days.filter((day) => day.people > 0)).toEqual([
      { day: "2026-03-02", people: 4, incomePaisa: 500_000 },
    ]);
  });

  it("counts the goodies to order, with sizes from small to large", async () => {
    expect((await read(owner)).goodies).toEqual([
      {
        nameBn: "টি-শার্ট",
        nameEn: "T-shirt",
        total: 3,
        sizes: [
          { size: "4-6", count: 1 },
          { size: "XL", count: 2 },
        ],
      },
      { nameBn: "মগ", nameEn: "Mug", total: 2, sizes: [] },
    ]);
  });

  it("works for an event without any tickets", async () => {
    expect(await read(owner, emptyEventId)).toMatchObject({
      registrations: 0,
      people: 0,
      incomePaisa: 0,
      ticketTypes: [],
      paymentMethods: [],
      goodies: [],
    });
  });

  it("hides every amount from staff who may not see payments", async () => {
    const statistics = await read(moderator);
    expect(statistics.people).toBe(4);
    expect(statistics.paymentMethods).toBeNull();
    const amounts = [statistics, ...statistics.days, ...statistics.ticketTypes];
    expect(amounts.every((entry) => entry.incomePaisa === null)).toBe(true);
  });

  it("stays closed to everyone else", async () => {
    expect((await open("")).status).toBe(401);
    expect((await open(await logInAs(api, "gate", SITE))).status).toBe(403);
    const rival = await logInAs(api, "owner", RIVAL);
    expect((await open(rival, eventId, RIVAL)).status).toBe(404);
    expect((await open(rival)).status).toBe(401);
  });
});

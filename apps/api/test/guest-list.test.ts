import type { GuestList, StaffRegistration } from "@occasio/contracts";
import sharp from "sharp";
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
import { startApi } from "./start-api.js";
import { logInNewGuest } from "./test-guest.js";
import { createOrganization, logInAs } from "./test-organization.js";
import { TEST_ENV } from "./test-services.js";

const SITE = "list-school";
const RIVAL = "list-rival";
const HOUR = 60 * 60 * 1000;
const GUEST_COUNT = 30;

describe("guest list", () => {
  const database = new Database(TEST_ENV);
  let api: Awaited<ReturnType<typeof startApi>>;
  let owner: string;
  let moderator: string;
  let gate: string;
  let rivalOwner: string;
  let eventId: string;
  let registrationId: string;

  beforeAll(async () => {
    const organizationId = await createOrganization(database, SITE);
    await createOrganization(database, RIVAL);
    api = await startApi(4112, { SHOW_LOGIN_CODES: "true" });
    owner = await logInAs(api, "owner", SITE);
    moderator = await logInAs(api, "moderator", SITE);
    gate = await logInAs(api, "gate", SITE);
    rivalOwner = await logInAs(api, "owner", RIVAL);

    await database.forOrganization(organizationId, async (transaction) => {
      const texts = { taglineBn: "", taglineEn: "", descriptionBn: "", descriptionEn: "" };
      const [event] = await transaction
        .insert(events)
        .values({
          ...texts,
          organizationId,
          slug: "fair",
          titleBn: "মেলা",
          titleEn: "Fair",
          venueBn: "",
          venueEn: "",
          startsAt: new Date(Date.now() + 2 * HOUR),
          endsAt: new Date(Date.now() + 3 * HOUR),
          registrationClosesAt: new Date(Date.now() + HOUR),
          status: "published",
        })
        .returning();
      if (!event) throw new Error("The event was not saved");
      eventId = event.id;
      const [ticketType] = await transaction
        .insert(ticketTypes)
        .values({
          organizationId,
          eventId,
          nameBn: "সাধারণ",
          nameEn: "General",
          descriptionBn: "",
          descriptionEn: "",
          pricePaisa: 50_000,
          capacity: 100,
          isActive: true,
        })
        .returning();
      if (!ticketType) throw new Error("The ticket type was not saved");

      for (let number = 0; number < GUEST_COUNT; number += 1) {
        // The first one is the newest, has paid, and brings a relative.
        const isFirst = number === 0;
        const [guest] = await transaction
          .insert(guests)
          .values({
            organizationId,
            phone: `+88017550000${String(number).padStart(2, "0")}`,
            name: isFirst ? "সুমাইয়া 100%" : `Guest ${number}`,
          })
          .returning();
        if (!guest) throw new Error("The guest was not saved");
        const [registration] = await transaction
          .insert(registrations)
          .values({
            organizationId,
            eventId,
            guestId: guest.id,
            amountPaisa: isFirst ? 100_000 : 50_000,
            status: isFirst ? "confirmed" : "pending",
            reservedUntil: new Date(),
            confirmedAt: isFirst ? new Date() : null,
            createdAt: new Date(Date.now() - number * 1000),
          })
          .returning();
        if (!registration) throw new Error("The registration was not saved");
        const names = isFirst ? ["সুমাইয়া", "Karim Chacha"] : [`Guest ${number}`];
        await transaction.insert(tickets).values(
          names.map((attendeeName, position) => ({
            organizationId,
            eventId,
            registrationId: registration.id,
            ticketTypeId: ticketType.id,
            position,
            attendeeName,
            pricePaisa: 50_000,
            code: isFirst ? `SECRETCODE${position}` : null,
          })),
        );
        if (!isFirst) continue;
        registrationId = registration.id;
        await transaction.insert(payments).values({
          organizationId,
          registrationId,
          method: "bkash",
          amountPaisa: 100_000,
          status: "succeeded",
          isDemo: true,
        });
      }
    });
  });
  afterAll(async () => {
    await api.stop();
    await database.onApplicationShutdown();
  });

  const open = (path: string, cookie = owner, site = SITE) =>
    api.send("GET", `/staff${path}`, { site, cookie });
  const list = async (query: Record<string, string> = {}, cookie = owner) => {
    const path = `/registrations?${new URLSearchParams(query)}`;
    return (await (await open(path, cookie)).json()) as GuestList;
  };

  it("shows the newest first, one page at a time", async () => {
    const first = await list();
    expect(first).toMatchObject({ total: GUEST_COUNT, pageCount: 2 });
    expect(first.entries).toHaveLength(25);
    expect(first.entries[0]).toMatchObject({
      id: registrationId,
      phone: "+8801755000000",
      ticketCount: 2,
      amountPaisa: 100_000,
      status: "confirmed",
    });
    const second = await list({ page: "2" });
    expect(second.entries).toHaveLength(5);
    const ids = [...first.entries, ...second.entries].map((entry) => entry.id);
    expect(new Set(ids).size).toBe(GUEST_COUNT);
  });

  it.each([
    ["a phone number", "01755-000000"],
    ["Bangla digits", "০১৭৫৫০০০০০০"],
    ["a relative's name in any case", "karim chacha"],
    ["a Bangla letter typed as one character", "সুমাই\u09df"],
    ["the same letter typed as two", "সুমাই\u09af\u09bc"],
    ["a percent sign as it is", "100%"],
  ])("finds a guest by %s", async (_way, search) => {
    const found = await list({ search });
    expect(found.entries.map((entry) => entry.id)).toEqual([registrationId]);
  });

  it("does not treat special characters as wildcards", async () => {
    expect((await list({ search: "%" })).total).toBe(1);
    expect((await list({ search: "_" })).total).toBe(0);
    expect((await list({ search: "\\" })).total).toBe(0);
    expect((await list({ search: "' or 1=1 --" })).total).toBe(0);
  });

  it("filters by event, and shows other organizations nothing", async () => {
    expect((await list({ eventId })).total).toBe(GUEST_COUNT);
    expect((await list({ eventId: registrationId })).total).toBe(0);
    expect((await list()).entries[0]?.event).toEqual({ titleBn: "মেলা", titleEn: "Fair" });
    const path = `/registrations?eventId=${eventId}`;
    const rival = await (await open(path, rivalOwner, RIVAL)).json();
    expect(rival).toEqual({ entries: [], total: 0, pageCount: 0 });
    expect((await open(path, gate)).status).toBe(403);
    expect((await open(path, "")).status).toBe(401);
  });

  it("sorts by the chosen column, and keeps every guest on one page only", async () => {
    const byName = await list({ sort: "name", direction: "asc" });
    // Bangla names come first, and then the English ones.
    expect(byName.entries.slice(0, 3).map((entry) => entry.guestName)).toEqual([
      "সুমাইয়া 100%",
      "Guest 1",
      "Guest 10",
    ]);

    expect((await list({ sort: "tickets" })).entries[0]?.id).toBe(registrationId);
    expect((await list({ sort: "amount" })).entries[0]?.id).toBe(registrationId);
    expect((await list({ sort: "status" })).entries[0]?.id).toBe(registrationId);
    const last = await list({ sort: "amount", direction: "asc", page: "2" });
    expect(last.entries.at(-1)?.id).toBe(registrationId);

    const oldest = await list({ direction: "asc" });
    expect(oldest.entries[0]?.guestName).toBe(`Guest ${GUEST_COUNT - 1}`);

    const first = await list({ sort: "status", direction: "asc" });
    const second = await list({ sort: "status", direction: "asc", page: "2" });
    const ids = [...first.entries, ...second.entries].map((entry) => entry.id);
    expect(new Set(ids).size).toBe(GUEST_COUNT);
  });

  it("does not sort by amount for staff who may not see payments", async () => {
    const sorted = await list({ sort: "amount", direction: "asc" }, moderator);
    const oldest = await list({ direction: "asc" }, moderator);
    expect(sorted).toEqual(oldest);
  });

  it("filters by payment and refuses nonsense", async () => {
    expect((await list({ status: "confirmed" })).total).toBe(1);
    expect((await list({ status: "pending" })).total).toBe(GUEST_COUNT - 1);
    for (const query of [
      "status=other",
      "page=0",
      "page=x",
      "eventId=x",
      "sort=phone",
      "search=a&search=b",
    ]) {
      expect((await open(`/registrations?${query}`)).status).toBe(400);
    }
  });

  it("shows one registration without the codes that open the gate", async () => {
    const response = await open(`/registrations/${registrationId}`);
    const text = await response.text();
    expect(text).not.toContain("SECRETCODE");
    const registration = JSON.parse(text) as StaffRegistration;
    expect(registration).toMatchObject({ paymentMethod: "bkash", amountPaisa: 100_000 });
    expect(registration.tickets.map((ticket) => ticket.attendeeName)).toEqual([
      "সুমাইয়া",
      "Karim Chacha",
    ]);
  });

  it("hides money from staff who may not see payments", async () => {
    const seen = await list({}, moderator);
    expect(seen.entries.every((entry) => entry.amountPaisa === null)).toBe(true);
    const one = await (await open(`/registrations/${registrationId}`, moderator)).json();
    expect(one).toMatchObject({ amountPaisa: null, paymentMethod: null });
    expect(JSON.stringify(one)).not.toContain("pricePaisa");
  });

  it("stays closed to everyone else", async () => {
    const paths = [`/registrations/${registrationId}`, `/registrations/${registrationId}/photo`];
    const guest = await logInNewGuest(api, SITE);
    for (const path of paths) {
      expect((await open(path, "")).status).toBe(401);
      expect((await open(path, guest)).status).toBe(401);
      expect((await open(path, gate)).status).toBe(403);
      expect((await open(path, rivalOwner, RIVAL)).status).toBe(404);
      expect((await open(path, rivalOwner, SITE)).status).toBe(401);
    }
  });

  it("lets permitted staff open the photo of a guest", async () => {
    const guest = await logInNewGuest(api, SITE);
    const [event] = (await (await api.send("GET", "/events", { site: SITE })).json()) as {
      slug: string;
    }[];
    const page = (await (
      await api.send("GET", `/events/${event?.slug}`, { site: SITE })
    ).json()) as { ticketTypes: { id: string }[] };
    const file = await sharp({
      create: { width: 30, height: 40, channels: 3, background: "red" },
    })
      .png()
      .toBuffer();
    await api.send("PUT", "/guest/me/photo", {
      site: SITE,
      cookie: guest,
      body: new Blob([new Uint8Array(file)], { type: "image/png" }),
    });
    const ticket = { ticketTypeId: page.ticketTypes[0]?.id, attendeeName: "Photo Guest" };
    const made = await api.send("POST", `/events/${event?.slug}/registration`, {
      site: SITE,
      cookie: guest,
      body: { tickets: [ticket] },
    });
    const { id } = (await made.json()) as { id: string };

    const photo = await open(`/registrations/${id}/photo`, moderator);
    expect(photo.status).toBe(200);
    expect(photo.headers.get("cache-control")).toBe("private, no-store");
    expect((await open(`/registrations/${id}/photo`, rivalOwner, RIVAL)).status).toBe(404);
    expect((await open(`/registrations/${registrationId}/photo`)).status).toBe(404);
  });
});

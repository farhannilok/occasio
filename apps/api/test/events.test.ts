import { randomInt } from "node:crypto";
import type { Event, EventWithTickets, TicketType } from "@occasio/contracts";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Database } from "@/database/database.js";
import { activityLog, ticketTypes } from "@/database/schema.js";
import { startApi } from "./start-api.js";
import { createOrganization, logInAs } from "./test-organization.js";
import { TEST_ENV } from "./test-services.js";

const SITE = "events-school";
const RIVAL = "events-rival";

const newEvent = (slug: string) => ({
  slug,
  titleBn: "পুনর্মিলনী",
  titleEn: "Reunion",
  taglineBn: "",
  taglineEn: "",
  descriptionBn: "",
  descriptionEn: "",
  venueBn: "মাঠ",
  venueEn: "Field",
  startsAt: "2099-01-01T10:00:00+06:00",
  endsAt: "2099-01-01T18:00:00+06:00",
  registrationClosesAt: "2098-12-25T23:59:00+06:00",
});
const newTicketType = {
  nameBn: "সাধারণ",
  nameEn: "General",
  descriptionBn: "",
  descriptionEn: "",
  pricePaisa: 50_000,
  capacity: 100,
  goodies: [],
  isActive: true,
};

describe("events", () => {
  const database = new Database(TEST_ENV);
  let api: Awaited<ReturnType<typeof startApi>>;
  let organizationId: string;
  let owner: string;
  let moderator: string;
  let gate: string;
  let rivalOwner: string;

  beforeAll(async () => {
    organizationId = await createOrganization(database, SITE);
    await createOrganization(database, RIVAL);
    api = await startApi(4107);
    owner = await logInAs(api, "owner", SITE);
    moderator = await logInAs(api, "moderator", SITE);
    gate = await logInAs(api, "gate", SITE);
    rivalOwner = await logInAs(api, "owner", RIVAL);
  });
  afterAll(async () => {
    await api.stop();
    await database.onApplicationShutdown();
  });

  const asOwner = (method: string, path: string, body?: object) =>
    api.send(method, `/staff/events${path}`, { site: SITE, cookie: owner, body });
  const visit = (path: string) => api.send("GET", `/events${path}`, { site: SITE });

  async function createEvent(slug: string): Promise<Event> {
    const response = await asOwner("POST", "", newEvent(slug));
    expect(response.status).toBe(201);
    return (await response.json()) as Event;
  }

  async function createPublishedEvent(slug: string): Promise<Event> {
    const event = await createEvent(slug);
    await asOwner("POST", `/${event.id}/ticket-types`, newTicketType);
    expect((await asOwner("PUT", `/${event.id}/status`, { status: "published" })).status).toBe(204);
    return event;
  }

  it("stays hidden until it is published, and needs a ticket first", async () => {
    const event = await createEvent("hidden");
    expect((await visit("/hidden")).status).toBe(404);

    const tooEarly = await asOwner("PUT", `/${event.id}/status`, { status: "published" });
    expect(await tooEarly.json()).toEqual({ code: "EVENT_NEEDS_TICKET" });

    await asOwner("POST", `/${event.id}/ticket-types`, newTicketType);
    await asOwner("PUT", `/${event.id}/status`, { status: "published" });
    const page = (await (await visit("/hidden")).json()) as EventWithTickets;
    expect(page).toMatchObject({ titleEn: "Reunion", ticketTypes: [{ pricePaisa: 50_000 }] });
    expect(Math.abs(Date.parse(page.serverNow) - Date.now())).toBeLessThan(5000);
  });

  it("hides a ticket that is switched off from visitors, but not from staff", async () => {
    const event = await createPublishedEvent("switched-off");
    const extra = await asOwner("POST", `/${event.id}/ticket-types`, newTicketType);
    const { id } = (await extra.json()) as TicketType;
    await asOwner("PUT", `/ticket-types/${id}`, { ...newTicketType, isActive: false });

    const visitorPage = (await (await visit("/switched-off")).json()) as EventWithTickets;
    const staffPage = (await (await asOwner("GET", `/${event.id}`)).json()) as EventWithTickets;
    expect(visitorPage.ticketTypes).toHaveLength(1);
    expect(staffPage.ticketTypes).toHaveLength(2);
  });

  it("shows visitors the next event first, and past ones last", async () => {
    const publishInYear = async (year: number) => {
      const day = `${year}-01-01T`;
      const event = await asOwner("POST", "", {
        ...newEvent(`year-${year}`),
        startsAt: `${day}10:00:00+06:00`,
        endsAt: `${day}18:00:00+06:00`,
        registrationClosesAt: `${day}09:00:00+06:00`,
      });
      const { id } = (await event.json()) as Event;
      await asOwner("POST", `/${id}/ticket-types`, newTicketType);
      expect((await asOwner("PUT", `/${id}/status`, { status: "published" })).status).toBe(204);
    };
    for (const year of [2001, 2098, 2002, 2097]) await publishInYear(year);

    const events = (await (await visit("")).json()) as Event[];
    const slugs = events.map((event) => event.slug).filter((slug) => slug.startsWith("year-"));
    expect(slugs).toEqual(["year-2097", "year-2098", "year-2002", "year-2001"]);
  });

  it("gives each event its own address, but lets organizations share a name", async () => {
    await createEvent("same-name");
    expect(await (await asOwner("POST", "", newEvent("same-name"))).json()).toEqual({
      code: "SLUG_TAKEN",
    });
    const elsewhere = await api.send("POST", "/staff/events", {
      site: RIVAL,
      cookie: rivalOwner,
      body: newEvent("same-name"),
    });
    expect(elsewhere.status).toBe(201);
  });

  it("lets a moderator move the deadline and nothing else", async () => {
    const event = await createPublishedEvent("moderated");
    const asModerator = (path: string, body: object) =>
      api.send("PUT", `/staff/events/${event.id}${path}`, { site: SITE, cookie: moderator, body });

    const closesAt = "2098-12-31T12:00:00.000Z";
    expect((await asModerator("/registration-deadline", { closesAt })).status).toBe(204);
    const page = (await (await visit("/moderated")).json()) as Event;
    expect(page.registrationClosesAt).toBe(closesAt);

    expect((await asModerator("", newEvent("moderated"))).status).toBe(403);
    expect((await asModerator("/status", { status: "draft" })).status).toBe(403);
  });

  it("closes registration early by the server's own clock", async () => {
    const event = await createPublishedEvent("closing");
    await asOwner("PUT", `/${event.id}/registration-deadline`, { closesAt: null });
    const page = (await (await visit("/closing")).json()) as EventWithTickets;
    expect(Date.parse(page.registrationClosesAt)).toBeLessThanOrEqual(Date.parse(page.serverNow));
  });

  it("lets gate staff look but not change anything", async () => {
    const event = await createEvent("gate");
    const visitAsGate = { site: SITE, cookie: gate };
    expect((await api.send("GET", "/staff/events", visitAsGate)).status).toBe(200);
    for (const [method, path, body] of [
      ["POST", "", newEvent("by-gate")],
      ["PUT", `/${event.id}/registration-deadline`, { closesAt: null }],
      ["POST", `/${event.id}/ticket-types`, newTicketType],
      [
        "PUT",
        `/${event.id}/requested-details`,
        {
          photo: "hidden",
          nickname: "hidden",
          email: "hidden",
          profession: "hidden",
          institute: "hidden",
        },
      ],
    ] as const) {
      const response = await api.send(method, `/staff/events${path}`, { ...visitAsGate, body });
      expect(response.status).toBe(403);
    }
  });

  it("is out of reach for another organization's owner", async () => {
    const event = await createPublishedEvent("private");
    const asRival = (method: string, path: string, body?: object) =>
      api.send(method, `/staff/events/${event.id}${path}`, {
        site: RIVAL,
        cookie: rivalOwner,
        body,
      });
    expect((await asRival("GET", "")).status).toBe(404);
    expect((await asRival("PUT", "", newEvent("stolen"))).status).toBe(404);
    expect((await asRival("PUT", "/registration-deadline", { closesAt: null })).status).toBe(404);
    expect((await asRival("POST", "/ticket-types", newTicketType)).status).toBe(404);
    expect((await api.send("GET", "/events/private", { site: RIVAL })).status).toBe(404);
  });

  it.each([
    ["ends before it starts", { endsAt: "2098-01-01T10:00:00+06:00" }],
    ["closes registration after the end", { registrationClosesAt: "2100-01-01T10:00:00+06:00" }],
    ["has no title", { titleBn: " " }],
    ["has a time without a zone", { startsAt: "2099-01-01T10:00:00" }],
    ["uses a reserved address", { slug: "admin" }],
  ])("refuses an event that %s", async (_reason, change) => {
    const response = await asOwner("POST", "", { ...newEvent("invalid"), ...change });
    expect(response.status).toBe(400);
  });

  it("refuses to move the end of an event before its registration deadline", async () => {
    const event = await createEvent("shortened");
    const { registrationClosesAt, ...details } = newEvent("shortened");
    const body = {
      ...details,
      startsAt: "2098-12-01T10:00:00+06:00",
      endsAt: "2098-12-01T18:00:00+06:00",
    };
    expect(Date.parse(body.endsAt)).toBeLessThan(Date.parse(registrationClosesAt));
    expect((await asOwner("PUT", `/${event.id}`, body)).status).toBe(400);
  });

  it.each([
    { pricePaisa: -1 },
    { pricePaisa: 10.5 },
    { capacity: 0 },
    { goodies: [{ nameBn: "", nameEn: "Mug", needsSize: false }] },
  ])("refuses a ticket with %j", async (change) => {
    const event = await createEvent(`refusal-${randomInt(1_000_000)}`);
    const body = { ...newTicketType, ...change };
    expect((await asOwner("POST", `/${event.id}/ticket-types`, body)).status).toBe(400);
  });

  it("records changes in a log that nobody can rewrite", async () => {
    const event = await createPublishedEvent("logged");
    const log = await database.forOrganization(organizationId, (transaction) =>
      transaction.select().from(activityLog).where(eq(activityLog.subjectId, event.id)),
    );
    expect(log.map((entry) => entry.action)).toEqual(["event.created", "event.status_changed"]);

    const rewriting = database.forOrganization(organizationId, (transaction) =>
      transaction.update(activityLog).set({ action: "nothing" }),
    );
    await expect(rewriting).rejects.toThrow();
  });

  it("cannot attach a ticket to another organization's event, even by a bug of ours", async () => {
    const rivalEvent = await api.send("POST", "/staff/events", {
      site: RIVAL,
      cookie: rivalOwner,
      body: newEvent("target"),
    });
    const { id: eventId } = (await rivalEvent.json()) as Event;
    const attaching = database.forOrganization(organizationId, (transaction) =>
      transaction.insert(ticketTypes).values({ ...newTicketType, organizationId, eventId }),
    );
    await expect(attaching).rejects.toThrow();
  });
});

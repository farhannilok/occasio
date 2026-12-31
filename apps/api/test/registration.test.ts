import type { EventWithTickets, Goody, Registration, StartedPayment } from "@occasio/contracts";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Database } from "@/database/database.js";
import { events, payments, registrations, tickets, ticketTypes } from "@/database/schema.js";
import { startApi } from "./start-api.js";
import { logInNewGuest } from "./test-guest.js";
import { createOrganization } from "./test-organization.js";
import { TEST_ENV } from "./test-services.js";

const SITE = "tickets-school";
const RIVAL = "tickets-rival";
const TICKET_CODE = /^[2-9A-HJ-NP-Z]{4}(-[2-9A-HJ-NP-Z]{4}){2}$/;
const HOUR = 60 * 60 * 1000;

describe("registering and paying", () => {
  const database = new Database(TEST_ENV);
  let api: Awaited<ReturnType<typeof startApi>>;
  let organizationId: string;

  beforeAll(async () => {
    organizationId = await createOrganization(database, SITE);
    await createOrganization(database, RIVAL);
    api = await startApi(4109, { SHOW_LOGIN_CODES: "true", DEMO_PAYMENTS: "true" });
  });
  afterAll(async () => {
    await api.stop();
    await database.onApplicationShutdown();
  });

  /** An event with one ticket type, open for another hour unless told otherwise. */
  async function createEvent(
    slug: string,
    { capacity = 10, pricePaisa = 50_000, change = {} as Partial<typeof events.$inferInsert> } = {},
  ) {
    return database.forOrganization(organizationId, async (transaction) => {
      const [event] = await transaction
        .insert(events)
        .values({
          organizationId,
          slug,
          titleBn: "মেলা",
          titleEn: "Fair",
          taglineBn: "",
          taglineEn: "",
          descriptionBn: "",
          descriptionEn: "",
          venueBn: "",
          venueEn: "",
          startsAt: new Date(Date.now() + 2 * HOUR),
          endsAt: new Date(Date.now() + 3 * HOUR),
          registrationClosesAt: new Date(Date.now() + HOUR),
          status: "published",
          ...change,
        })
        .returning();
      if (!event) throw new Error("The event was not saved");
      const [ticketType] = await transaction
        .insert(ticketTypes)
        .values({
          organizationId,
          eventId: event.id,
          nameBn: "সাধারণ",
          nameEn: "General",
          descriptionBn: "",
          descriptionEn: "",
          pricePaisa,
          capacity,
          isActive: true,
        })
        .returning();
      if (!ticketType) throw new Error("The ticket type was not saved");
      return { slug, eventId: event.id, ticketTypeId: ticketType.id };
    });
  }
  type TestEvent = Awaited<ReturnType<typeof createEvent>>;

  /** Adds a copy of the event's ticket type at another price, and returns its id. */
  async function addTicketType(event: TestEvent, pricePaisa: number): Promise<string> {
    return database.forOrganization(organizationId, async (transaction) => {
      const [original] = await transaction
        .select()
        .from(ticketTypes)
        .where(eq(ticketTypes.id, event.ticketTypeId));
      if (!original) throw new Error("The ticket type is missing");
      const { id: _id, ...details } = original;
      const [created] = await transaction
        .insert(ticketTypes)
        .values({ ...details, pricePaisa })
        .returning();
      if (!created) throw new Error("The ticket type was not saved");
      return created.id;
    });
  }

  const newGuest = () => logInNewGuest(api, SITE);
  const send = (method: string, path: string, cookie: string, body?: object, site = SITE) =>
    api.send(method, path, { site, cookie, body });
  const register = (event: TestEvent, cookie: string, change = {}) =>
    registerAll(event, cookie, [{ ticketTypeId: event.ticketTypeId, ...change }]);
  const registerAll = (event: TestEvent, cookie: string, people: object[]) =>
    send("POST", `/events/${event.slug}/registration`, cookie, {
      tickets: people.map((person) => ({
        ticketTypeId: event.ticketTypeId,
        attendeeName: "Rahim",
        ...person,
      })),
    });
  const readJson = async <Body>(response: Promise<Response>) =>
    (await (await response).json()) as Body;
  const read = (id: string, cookie: string) =>
    readJson<Registration>(send("GET", `/registrations/${id}`, cookie));
  const finish = (paymentId: string, cookie: string, isSuccessful = true) =>
    send("POST", `/demo-payments/${paymentId}`, cookie, { isSuccessful });

  async function startPayment(registrationId: string, cookie: string): Promise<string> {
    const path = `/registrations/${registrationId}/payments`;
    const response = await send("POST", path, cookie, { method: "bkash" });
    expect(response.status).toBe(201);
    const { checkoutPath } = (await response.json()) as StartedPayment;
    return checkoutPath.split("/").at(-1) ?? "";
  }

  const expireReservation = (registrationId: string) =>
    database.forOrganization(organizationId, (transaction) =>
      transaction
        .update(registrations)
        .set({ reservedUntil: new Date(Date.now() - 1000) })
        .where(eq(registrations.id, registrationId)),
    );

  it("gives a ticket only after a successful payment", async () => {
    const event = await createEvent("journey");
    const guest = await newGuest();
    const registration = await readJson<Registration>(register(event, guest));
    expect(registration).toMatchObject({
      status: "pending",
      amountPaisa: 50_000,
      tickets: [{ attendeeName: "Rahim", code: null }],
    });

    const failing = await startPayment(registration.id, guest);
    expect((await finish(failing, guest, false)).status).toBe(204);
    expect(await read(registration.id, guest)).toMatchObject({
      status: "pending",
      tickets: [{ code: null }],
    });

    const paying = await startPayment(registration.id, guest);
    expect((await finish(paying, guest)).status).toBe(204);
    const paid = await read(registration.id, guest);
    expect(paid.status).toBe("confirmed");
    expect(paid.tickets[0]?.code).toMatch(TICKET_CODE);
  });

  it("confirms a free ticket without a payment", async () => {
    const event = await createEvent("free", { pricePaisa: 0 });
    const registration = await readJson<Registration>(register(event, await newGuest()));
    expect(registration.status).toBe("confirmed");
    expect(registration.tickets[0]?.code).toMatch(TICKET_CODE);
  });

  it("never gives away more places than there are, even all at the same moment", async () => {
    const event = await createEvent("rush", { capacity: 3 });
    const guests = await Promise.all(Array.from({ length: 12 }, newGuest));
    const responses = await Promise.all(guests.map((guest) => register(event, guest)));
    expect(responses.filter((response) => response.ok)).toHaveLength(3);
    expect(responses.filter((response) => response.status === 409)).toHaveLength(9);

    const page = await readJson<EventWithTickets>(send("GET", "/events/rush", ""));
    expect(page.ticketTypes[0]?.isSoldOut).toBe(true);
  });

  it("gives a place back when it was not paid for in time", async () => {
    const event = await createEvent("expiring", { capacity: 1 });
    const slow = await newGuest();
    const registration = await readJson<Registration>(register(event, slow));
    const paymentId = await startPayment(registration.id, slow);

    const quick = await newGuest();
    expect(await readJson(register(event, quick))).toEqual({ code: "SOLD_OUT" });
    await expireReservation(registration.id);
    expect((await register(event, quick)).status).toBe(201);

    // The slow guest is too late now, on every path.
    expect(await readJson(finish(paymentId, slow))).toEqual({ code: "RESERVATION_EXPIRED" });
    expect(await readJson(register(event, slow))).toEqual({ code: "SOLD_OUT" });
    expect((await read(registration.id, slow)).status).toBe("pending");
  });

  it("sells tickets for a whole family in one payment", async () => {
    const event = await createEvent("family", { capacity: 4 });
    const guest = await newGuest();
    const names = ["Rahim", "Karima", "Little Rafi"].map((attendeeName) => ({ attendeeName }));
    const registration = await readJson<Registration>(registerAll(event, guest, names));
    expect(registration.amountPaisa).toBe(150_000);

    // Two more do not fit, and nobody gets half of what they asked for.
    const other = await newGuest();
    expect(await readJson(registerAll(event, other, [{}, {}]))).toEqual({ code: "SOLD_OUT" });
    expect(await readJson(send("GET", "/registrations", other))).toEqual([]);

    await finish(await startPayment(registration.id, guest), guest);
    const { tickets } = await read(registration.id, guest);
    expect(tickets.map((ticket) => ticket.attendeeName)).toEqual([
      "Rahim",
      "Karima",
      "Little Rafi",
    ]);
    expect(new Set(tickets.map((ticket) => ticket.code)).size).toBe(3);
    for (const { code } of tickets) expect(code).toMatch(TICKET_CODE);
  });

  it("asks for a size only when a goody needs one, and keeps what was promised", async () => {
    const event = await createEvent("goodies", { pricePaisa: 0 });
    const setGoodies = (goodies: Goody[]) =>
      database.forOrganization(organizationId, (transaction) =>
        transaction
          .update(ticketTypes)
          .set({ goodies })
          .where(eq(ticketTypes.id, event.ticketTypeId)),
      );
    const guest = await newGuest();
    const plain = await readJson<Registration>(register(event, guest, { size: "L" }));
    expect(plain.tickets[0]).toMatchObject({ goodies: [], size: null });

    const shirt = { nameBn: "টি-শার্ট", nameEn: "T-shirt", needsSize: true };
    await setGoodies([shirt]);
    expect((await register(event, guest)).status).toBe(400);
    expect((await register(event, guest, { size: "HUGE" })).status).toBe(400);
    const sized = await readJson<Registration>(register(event, guest, { size: "7-9" }));
    expect(sized.tickets[0]).toMatchObject({ goodies: [shirt], size: "7-9" });

    await setGoodies([]);
    expect((await read(sized.id, guest)).tickets[0]?.goodies).toEqual([shirt]);
  });

  it("replaces an unpaid choice, but adds to one that is paid", async () => {
    const event = await createEvent("changing", { capacity: 3 });
    const guest = await newGuest();
    const first = await readJson<Registration>(registerAll(event, guest, [{}, {}, {}]));
    const changed = await readJson<Registration>(registerAll(event, guest, [{}, {}]));
    expect(changed).toMatchObject({ id: first.id, amountPaisa: 100_000 });
    await finish(await startPayment(changed.id, guest), guest);

    const added = await readJson<Registration>(register(event, guest));
    expect(added.id).not.toBe(first.id);
    expect(added.amountPaisa).toBe(50_000);
    expect((await read(first.id, guest)).tickets).toHaveLength(2);
    expect((await register(event, await newGuest())).status).toBe(409);
  });

  it("limits how many tickets one guest can have", async () => {
    const event = await createEvent("limited", { pricePaisa: 0, capacity: 50 });
    const guest = await newGuest();
    const people = (count: number) => Array.from({ length: count }, () => ({}));
    expect((await registerAll(event, guest, people(11))).status).toBe(400);
    expect((await registerAll(event, guest, [])).status).toBe(400);
    expect((await registerAll(event, guest, people(6))).status).toBe(201);
    const refused = { code: "TICKET_LIMIT_REACHED" };
    expect(await readJson(registerAll(event, guest, people(5)))).toEqual(refused);

    // Four more are allowed, but not to several requests at the same moment.
    const rush = await Promise.all([1, 2, 3].map(() => registerAll(event, guest, people(4))));
    expect(rush.filter((response) => response.ok)).toHaveLength(1);
  });

  it("never waits forever when guests choose the same tickets in a different order", async () => {
    const event = await createEvent("crossing", { capacity: 50 });
    const [first, second] = [event.ticketTypeId, await addTicketType(event, 70_000)];
    const guests = await Promise.all(Array.from({ length: 10 }, newGuest));
    const responses = await Promise.all(
      guests.map((guest, index) => {
        const order = index % 2 ? [first, second] : [second, first];
        return registerAll(
          event,
          guest,
          order.map((ticketTypeId) => ({ ticketTypeId })),
        );
      }),
    );
    for (const response of responses) {
      expect(await response.json()).toMatchObject({ amountPaisa: 120_000 });
    }
  });

  it("can never delete a ticket that was paid for", async () => {
    const event = await createEvent("kept", { pricePaisa: 0 });
    const { id } = await readJson<Registration>(register(event, await newGuest()));
    const deleted = await database.forOrganization(organizationId, (transaction) =>
      transaction.delete(tickets).where(eq(tickets.registrationId, id)).returning(),
    );
    expect(deleted).toEqual([]);
  });

  it("keeps one unpaid choice per guest, however fast they press the button", async () => {
    const event = await createEvent("impatient");
    const guest = await newGuest();
    const replies = await Promise.all(
      Array.from({ length: 5 }, () => readJson<Registration>(register(event, guest))),
    );
    expect(new Set(replies.map((reply) => reply.id)).size).toBe(1);

    const registrationId = replies[0]?.id ?? "";
    await finish(await startPayment(registrationId, guest), guest);
    expect(
      await readJson(
        send("POST", `/registrations/${registrationId}/payments`, guest, { method: "card" }),
      ),
    ).toEqual({ code: "ALREADY_PAID" });
  });

  it("counts one payment once, even if the answer arrives several times", async () => {
    const event = await createEvent("repeated");
    const guest = await newGuest();
    const { id } = await readJson<Registration>(register(event, guest));
    const [first, second] = [await startPayment(id, guest), await startPayment(id, guest)];
    const answers = await Promise.all([first, first, second].map((one) => finish(one, guest)));
    expect(answers.filter((answer) => answer.ok)).toHaveLength(1);

    const saved = await database.forOrganization(organizationId, (transaction) =>
      transaction.select().from(payments).where(eq(payments.registrationId, id)),
    );
    expect(saved.filter((payment) => payment.status === "succeeded")).toHaveLength(1);
  });

  it("cannot use a payment for a cheap ticket to get an expensive one", async () => {
    const event = await createEvent("switching", { pricePaisa: 100 });
    const expensive = await addTicketType(event, 900_000);
    const guest = await newGuest();
    const { id } = await readJson<Registration>(register(event, guest));
    const cheapPayment = await startPayment(id, guest);
    const switched = await readJson<Registration>(
      register(event, guest, { ticketTypeId: expensive }),
    );
    expect(switched).toMatchObject({ id, amountPaisa: 900_000 });
    expect((await finish(cheapPayment, guest)).status).toBe(404);
    expect((await read(id, guest)).status).toBe("pending");
  });

  it("closes with the deadline and hides drafts", async () => {
    const closed = await createEvent("closed", {
      change: { registrationClosesAt: new Date(Date.now() - 1000) },
    });
    const draft = await createEvent("draft", { change: { status: "draft" } });
    const guest = await newGuest();
    expect(await readJson(register(closed, guest))).toEqual({ code: "REGISTRATION_CLOSED" });
    expect((await register(draft, guest)).status).toBe(404);
  });

  it("refuses a ticket of another event, a missing name and an unknown method", async () => {
    const [event, other] = [await createEvent("one"), await createEvent("two")];
    const guest = await newGuest();
    const wrongTicket = await register(event, guest, { ticketTypeId: other.ticketTypeId });
    expect(wrongTicket.status).toBe(404);
    expect((await register(event, guest, { attendeeName: " " })).status).toBe(400);
    const { id } = await readJson<Registration>(register(event, guest));
    const path = `/registrations/${id}/payments`;
    expect((await send("POST", path, guest, { method: "cash" })).status).toBe(400);
  });

  it("is invisible to other guests, strangers and other organizations", async () => {
    const event = await createEvent("private-place");
    const owner = await newGuest();
    const { id } = await readJson<Registration>(register(event, owner));
    const paymentId = await startPayment(id, owner);

    const stranger = await newGuest();
    expect((await send("GET", `/registrations/${id}`, stranger)).status).toBe(404);
    expect(await readJson(send("GET", "/registrations", stranger))).toEqual([]);
    expect((await finish(paymentId, stranger)).status).toBe(404);
    const pay = send("POST", `/registrations/${id}/payments`, stranger, { method: "bkash" });
    expect((await pay).status).toBe(404);

    expect((await send("GET", `/registrations/${id}`, "")).status).toBe(401);
    expect((await register(event, "")).status).toBe(401);
    const elsewhere = send("GET", `/registrations/${id}`, owner, undefined, RIVAL);
    expect((await elsewhere).status).toBe(401);
    expect(await readJson(send("GET", "/registrations", owner))).toHaveLength(1);
  });

  it("remembers the first name a guest gives", async () => {
    const guest = await newGuest();
    await register(await createEvent("name-one"), guest, { attendeeName: "Karim" });
    await register(await createEvent("name-two"), guest, { attendeeName: "Someone Else" });
    expect(await readJson(send("GET", "/guest/me", guest))).toMatchObject({ name: "Karim" });
  });
});

describe("without demo payments", () => {
  const database = new Database(TEST_ENV);
  let api: Awaited<ReturnType<typeof startApi>>;

  beforeAll(async () => {
    await createOrganization(database, "no-demo");
    api = await startApi(4110, { SHOW_LOGIN_CODES: "true" });
  });
  afterAll(async () => {
    await api.stop();
    await database.onApplicationShutdown();
  });

  it("offers no way to confirm a payment by hand", async () => {
    const cookie = await logInNewGuest(api, "no-demo");
    const response = await api.send("POST", `/demo-payments/${crypto.randomUUID()}`, {
      site: "no-demo",
      cookie,
      body: { isSuccessful: true },
    });
    expect(response.status).toBe(404);
  });
});

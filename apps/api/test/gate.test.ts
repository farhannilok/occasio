import { randomUUID } from "node:crypto";
import type { GateTicket, GuestProfile, Registration } from "@occasio/contracts";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Database } from "@/database/database.js";
import { activityLog, events, tickets, ticketTypes } from "@/database/schema.js";
import { startApi } from "./start-api.js";
import { logInNewGuest } from "./test-guest.js";
import { createOrganization, logInAs } from "./test-organization.js";
import { TEST_ENV } from "./test-services.js";

const SITE = "gate-school";
const RIVAL = "gate-rival";
const HOUR = 60 * 60 * 1000;
const MUG = { nameBn: "মগ", nameEn: "Mug", needsSize: false };

describe("the gate", () => {
  const database = new Database(TEST_ENV);
  let api: Awaited<ReturnType<typeof startApi>>;
  let organizationId: string;
  let gate: string;
  let fair: Awaited<ReturnType<typeof createEvent>>;
  let concert: Awaited<ReturnType<typeof createEvent>>;
  let photo: Blob;

  beforeAll(async () => {
    organizationId = await createOrganization(database, SITE);
    await createOrganization(database, RIVAL);
    api = await startApi(4114, { SHOW_LOGIN_CODES: "true", DEMO_PAYMENTS: "true" });
    gate = await logInAs(api, "gate", SITE);
    fair = await createEvent("fair", 0);
    concert = await createEvent("concert", 50_000);
    const picture = sharp({ create: { width: 30, height: 40, channels: 3, background: "red" } });
    photo = new Blob([new Uint8Array(await picture.png().toBuffer())], { type: "image/png" });
  });
  afterAll(async () => {
    await api.stop();
    await database.onApplicationShutdown();
  });

  async function createEvent(slug: string, pricePaisa: number) {
    return database.forOrganization(organizationId, async (transaction) => {
      const [event] = await transaction
        .insert(events)
        .values({
          organizationId,
          slug,
          titleBn: slug,
          titleEn: slug,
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
          capacity: 100,
          goodies: [MUG],
          isActive: true,
        })
        .returning();
      if (!ticketType) throw new Error("The ticket type was not saved");
      return { id: event.id, slug, ticketTypeId: ticketType.id };
    });
  }

  const send = (method: string, path: string, cookie: string, body?: object, site = SITE) =>
    api.send(method, path, { site, cookie, body });
  const register = async (event: typeof fair, guest: string, names = ["Rahim"]) => {
    const response = await send("POST", `/events/${event.slug}/registration`, guest, {
      tickets: names.map((attendeeName) => ({ attendeeName, ticketTypeId: event.ticketTypeId })),
    });
    return (await response.json()) as Registration;
  };
  const newTicket = async () => {
    const { tickets } = await register(fair, await logInNewGuest(api, SITE));
    return { id: tickets[0]?.id ?? "", code: tickets[0]?.code ?? "" };
  };
  const find = (code: string, eventId = fair.id, cookie = gate) =>
    send("POST", "/staff/gate/find", cookie, { eventId, code });
  const enter = (ticketId: string, attemptId: string = randomUUID()) =>
    send("PUT", `/staff/gate/tickets/${ticketId}/entry`, gate, { attemptId });
  const readCode = async (response: Response) => ((await response.json()) as { code: string }).code;

  it("finds a ticket, also when the code is typed carelessly", async () => {
    const { id, code } = await newTicket();
    for (const typed of [code, ` ${code.toLowerCase().replaceAll("-", " ")} `]) {
      const ticket = (await (await find(typed)).json()) as GateTicket;
      expect(ticket).toMatchObject({ id, attendeeName: "Rahim", entered: null, goodies: [MUG] });
      expect(JSON.stringify(ticket)).not.toMatch(/phone|paisa/i);
    }
  });

  it("explains what is wrong with a ticket", async () => {
    const { code } = await newTicket();
    expect(await readCode(await find(code, concert.id))).toBe("TICKET_FOR_OTHER_EVENT");
    expect(await readCode(await find("AAAA-BBBB-CCCC"))).toBe("TICKET_UNKNOWN");
    expect(await readCode(await find("https://example.com"))).toBe("VALIDATION_FAILED");
  });

  it("lets a ticket in once, and says who did it", async () => {
    const { id, code } = await newTicket();
    const entered = (await (await enter(id)).json()) as GateTicket;
    expect(entered.entered).toMatchObject({ by: "gate" });
    const again = await enter(id);
    expect(again.status).toBe(409);
    expect(await readCode(again)).toBe("ALREADY_ENTERED");
    expect((await (await find(code)).json()) as GateTicket).toMatchObject(entered);
  });

  it("does not take a repeated request for a second person", async () => {
    const { id } = await newTicket();
    const attemptId = randomUUID();
    const first = (await (await enter(id, attemptId)).json()) as GateTicket;
    const repeated = await enter(id, attemptId);
    expect(repeated.status).toBe(200);
    expect(await repeated.json()).toEqual(first);
  });

  it("lets in only one of ten people with the same ticket at the same moment", async () => {
    const { id } = await newTicket();
    const answers = await Promise.all(Array.from({ length: 10 }, () => enter(id)));
    expect(answers.filter((answer) => answer.status === 200)).toHaveLength(1);
    expect(answers.filter((answer) => answer.status === 409)).toHaveLength(9);
  });

  it("gives goodies once", async () => {
    const { id } = await newTicket();
    const path = `/staff/gate/tickets/${id}/goodies`;
    const attemptId = randomUUID();
    const given = (await (await send("PUT", path, gate, { attemptId })).json()) as GateTicket;
    expect(given.goodiesGiven).toMatchObject({ by: "gate" });
    expect((await send("PUT", path, gate, { attemptId })).status).toBe(200);
    const second = await send("PUT", path, gate, { attemptId: randomUUID() });
    expect(await readCode(second)).toBe("GOODIES_ALREADY_GIVEN");
  });

  it("can undo a mistake, and writes down every step", async () => {
    const { id } = await newTicket();
    await enter(id);
    const undone = await send("DELETE", `/staff/gate/tickets/${id}/entry`, gate);
    expect(((await undone.json()) as GateTicket).entered).toBeNull();
    expect((await send("DELETE", `/staff/gate/tickets/${id}/entry`, gate)).status).toBe(200);
    expect((await enter(id)).status).toBe(200);
    const log = await database.forOrganization(organizationId, (transaction) =>
      transaction.select().from(activityLog).where(eq(activityLog.subjectId, id)),
    );
    expect(log.map((entry) => entry.action).sort()).toEqual([
      "ticket.entered",
      "ticket.entered",
      "ticket.entry_undone",
    ]);
  });

  it("never lets in an unpaid ticket", async () => {
    const { tickets: unpaid } = await register(concert, await logInNewGuest(api, SITE));
    const id = unpaid[0]?.id ?? "";
    expect(await readCode(await enter(id))).toBe("TICKET_UNKNOWN");
    // Not even when our own code makes a mistake.
    const force = database.forOrganization(organizationId, (transaction) =>
      transaction.update(tickets).set({ enteredAt: new Date() }).where(eq(tickets.id, id)),
    );
    await expect(force).rejects.toThrow();
  });

  it("counts who has entered", async () => {
    const readCounts = async () =>
      (await (await send("GET", `/staff/gate/events/${fair.id}`, gate)).json()) as {
        entered: number;
        total: number;
      };
    const before = await readCounts();
    await enter((await newTicket()).id);
    expect(await readCounts()).toEqual({ entered: before.entered + 1, total: before.total + 1 });
  });

  it("shows the photo on the guest's own ticket only", async () => {
    const guest = await logInNewGuest(api, SITE);
    await send("PUT", "/guest/me/photo", guest, photo);
    const { tickets: family } = await register(fair, guest, ["Rahim", "Karima"]);
    const [own, other] = family;
    const open = (id = "", cookie = gate, site = SITE) =>
      send("GET", `/staff/gate/tickets/${id}/photo`, cookie, undefined, site);
    expect((await open(own?.id)).status).toBe(200);
    expect((await open(other?.id)).status).toBe(404);
    expect((await open(own?.id, guest)).status).toBe(401);
    expect((await open(own?.id, await logInAs(api, "owner", RIVAL), RIVAL)).status).toBe(404);
  });

  it("locks the photo of a paid ticket until staff remove it", async () => {
    const guest = await logInNewGuest(api, SITE);
    const upload = () => send("PUT", "/guest/me/photo", guest, photo);
    await upload();
    // Still free to change while nothing is paid.
    expect((await upload()).status).toBe(204);
    const { id } = await register(fair, guest);
    expect(await readCode(await upload())).toBe("PHOTO_LOCKED");
    expect(await readCode(await send("DELETE", "/guest/me/photo", guest))).toBe("PHOTO_LOCKED");
    expect((await send("GET", "/guest/me/photo", guest)).status).toBe(200);

    const path = `/staff/registrations/${id}/photo`;
    expect((await send("DELETE", path, gate)).status).toBe(403);
    expect((await send("DELETE", path, await logInAs(api, "owner", SITE))).status).toBe(204);
    const profile = (await (await send("GET", "/guest/me", guest)).json()) as GuestProfile;
    expect(profile.photoImageId).toBeNull();
    expect((await upload()).status).toBe(204);
  });

  it("stays closed to everyone else", async () => {
    const { id, code } = await newTicket();
    const guest = await logInNewGuest(api, SITE);
    const rival = await logInAs(api, "owner", RIVAL);
    expect((await find(code, fair.id, "")).status).toBe(401);
    expect((await find(code, fair.id, guest)).status).toBe(401);
    const asRival = (method: string, path: string, body?: object) =>
      send(method, `/staff/gate/${path}`, rival, body, RIVAL);
    expect((await asRival("POST", "find", { eventId: fair.id, code })).status).toBe(404);
    expect((await asRival("GET", `events/${fair.id}`)).status).toBe(404);
    const attempt = { attemptId: randomUUID() };
    expect((await asRival("PUT", `tickets/${id}/entry`, attempt)).status).toBe(404);
    expect((await enter(id)).status).toBe(200);
  });
});

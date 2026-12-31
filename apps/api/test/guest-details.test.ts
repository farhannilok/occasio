import type {
  Event,
  GuestDetails,
  GuestProfile,
  Registration,
  RequestedDetails,
} from "@occasio/contracts";
import { eq } from "drizzle-orm";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Database } from "@/database/database.js";
import { events, ticketTypes } from "@/database/schema.js";
import { startApi } from "./start-api.js";
import { logInNewGuest } from "./test-guest.js";
import { createOrganization } from "./test-organization.js";
import { TEST_ENV } from "./test-services.js";

const SITE = "details-school";
const RIVAL = "details-rival";
const HOUR = 60 * 60 * 1000;
const NOTHING: RequestedDetails = {
  photo: "hidden",
  nickname: "hidden",
  email: "hidden",
  profession: "hidden",
  institute: "hidden",
};
const DETAILS: GuestDetails = {
  name: "Rahim Uddin",
  nickname: "Rahim",
  contactEmail: "rahim@example.com",
  designation: "Teacher",
  workplace: "Green School",
  institute: "Dhaka University",
};

describe("guest details", () => {
  const database = new Database(TEST_ENV);
  let api: Awaited<ReturnType<typeof startApi>>;
  let organizationId: string;
  let photo: Blob;

  beforeAll(async () => {
    organizationId = await createOrganization(database, SITE);
    await createOrganization(database, RIVAL);
    api = await startApi(4111, { SHOW_LOGIN_CODES: "true", DEMO_PAYMENTS: "true" });
    const picture = sharp({ create: { width: 900, height: 1200, channels: 3, background: "red" } });
    // A phone writes where the photo was taken into the file.
    const file = await picture
      .withExif({ IFD0: { Copyright: "secret place" } })
      .jpeg()
      .toBuffer();
    photo = new Blob([new Uint8Array(file)], { type: "image/jpeg" });
  });
  afterAll(async () => {
    await api.stop();
    await database.onApplicationShutdown();
  });

  const newGuest = () => logInNewGuest(api, SITE);
  const send = (method: string, path: string, cookie: string, body?: object, site = SITE) =>
    api.send(method, path, { site, cookie, body });
  const readProfile = async (cookie: string) =>
    (await (await send("GET", "/guest/me", cookie)).json()) as GuestProfile;

  /** A free event, so that registering confirms at once. */
  async function createEvent(slug: string, requested: Partial<RequestedDetails>) {
    return database.forOrganization(organizationId, async (transaction) => {
      const text = { taglineBn: "", taglineEn: "", descriptionBn: "", descriptionEn: "" };
      const [event] = await transaction
        .insert(events)
        .values({
          ...text,
          organizationId,
          slug,
          titleBn: "মেলা",
          titleEn: "Fair",
          venueBn: "",
          venueEn: "",
          startsAt: new Date(Date.now() + 2 * HOUR),
          endsAt: new Date(Date.now() + 3 * HOUR),
          registrationClosesAt: new Date(Date.now() + HOUR),
          status: "published",
          requestedDetails: { ...NOTHING, ...requested },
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
          pricePaisa: 0,
          capacity: 50,
          isActive: true,
        })
        .returning();
      return { id: event.id, slug, ticketTypeId: ticketType?.id };
    });
  }
  const register = (
    event: Awaited<ReturnType<typeof createEvent>>,
    cookie: string,
    names: string[],
    guestDetails?: Partial<GuestDetails>,
  ) =>
    send("POST", `/events/${event.slug}/registration`, cookie, {
      tickets: names.map((attendeeName) => ({ attendeeName, ticketTypeId: event.ticketTypeId })),
      guestDetails,
    });

  it("saves what a guest writes in their profile", async () => {
    const guest = await newGuest();
    expect((await send("PUT", "/guest/me", guest, DETAILS)).status).toBe(204);
    expect(await readProfile(guest)).toMatchObject({ ...DETAILS, email: null, photoImageId: null });
    const wrong = { ...DETAILS, contactEmail: "not an email" };
    expect((await send("PUT", "/guest/me", guest, wrong)).status).toBe(400);
    expect((await send("PUT", "/guest/me", "", DETAILS)).status).toBe(401);
  });

  it("never lets a contact email be used to log in or change the phone number", async () => {
    const guest = await newGuest();
    const { phone } = await readProfile(guest);
    await send("PUT", "/guest/me", guest, { ...DETAILS, email: "a@b.co", phone: "+8801700000000" });
    expect(await readProfile(guest)).toMatchObject({ phone, email: null });
  });

  it("shows a photo only to the guest it belongs to", async () => {
    const guest = await newGuest();
    expect((await send("PUT", "/guest/me/photo", guest, photo)).status).toBe(204);
    const { photoImageId } = await readProfile(guest);

    const own = await send("GET", "/guest/me/photo", guest);
    expect(own.headers.get("cache-control")).toBe("private, no-store");
    const saved = sharp(Buffer.from(await own.arrayBuffer()));
    expect(await saved.metadata()).toMatchObject({ format: "webp", width: 600, height: 800 });
    expect((await saved.metadata()).exif).toBeUndefined();

    // Not through the public address, even for someone who learns the id.
    expect((await send("GET", `/images/${photoImageId}`, guest)).status).toBe(404);
    expect((await send("GET", `/images/private%2F${photoImageId}`, guest)).status).toBe(400);
    expect((await send("GET", "/guest/me/photo", await newGuest())).status).toBe(404);
    expect((await send("GET", "/guest/me/photo", "")).status).toBe(401);
    expect((await send("GET", "/guest/me/photo", guest, undefined, RIVAL)).status).toBe(401);

    expect((await send("DELETE", "/guest/me/photo", guest)).status).toBe(204);
    expect((await send("GET", "/guest/me/photo", guest)).status).toBe(404);
  });

  it("refuses a file that is not a picture", async () => {
    const guest = await newGuest();
    const fake = new Blob(["<script>alert(1)</script>"], { type: "image/png" });
    expect((await send("PUT", "/guest/me/photo", guest, fake)).status).toBe(400);
    expect((await readProfile(guest)).photoImageId).toBeNull();
  });

  it("asks only for what the event requires, and remembers it for the next one", async () => {
    const event = await createEvent("asking", {
      photo: "required",
      profession: "required",
      nickname: "optional",
    });
    const guest = await newGuest();
    const missing = await register(event, guest, ["Rahim"], { designation: "Teacher" });
    expect(await missing.json()).toEqual({ code: "DETAILS_MISSING" });

    await send("PUT", "/guest/me/photo", guest, photo);
    const noJob = await register(event, guest, ["Rahim"]);
    expect(await noJob.json()).toEqual({ code: "DETAILS_MISSING" });
    const complete = await register(event, guest, ["Rahim"], { designation: "Teacher" });
    expect(complete.status).toBe(201);

    const next = await createEvent("asking-again", { photo: "required", profession: "required" });
    expect((await register(next, guest, ["Rahim"])).status).toBe(201);
  });

  it("marks one ticket as the guest's own, and asks nothing for later company", async () => {
    const event = await createEvent("own-ticket", { nickname: "required" });
    const guest = await newGuest();
    const first = await register(event, guest, ["Rahim", "Karima"], { nickname: "R" });
    const { tickets } = (await first.json()) as Registration;
    expect(tickets.map((ticket) => ticket.isForGuest)).toEqual([true, false]);

    const changed = { nickname: null };
    expect((await register(event, guest, ["Rafi"], changed)).status).toBe(201);
    const second = (await (await register(event, guest, ["Mina"])).json()) as Registration;
    expect(second.tickets[0]?.isForGuest).toBe(false);
    expect((await readProfile(guest)).nickname).toBe("R");
  });

  it("shows visitors what an event asks for", async () => {
    await createEvent("open-question", { institute: "optional" });
    const page = (await (await send("GET", "/events/open-question", "")).json()) as Event;
    expect(page.requestedDetails).toEqual({ ...NOTHING, institute: "optional" });
    const [saved] = await database.forOrganization(organizationId, (transaction) =>
      transaction.select().from(events).where(eq(events.slug, "open-question")),
    );
    const path = `/staff/events/${saved?.id}/requested-details`;
    expect((await send("PUT", path, await newGuest(), NOTHING)).status).toBe(401);
  });
});

import type { Event, EventImageKind } from "@occasio/contracts";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Database } from "@/database/database.js";
import { startApi } from "./start-api.js";
import { createOrganization, logInAs } from "./test-organization.js";
import { TEST_ENV } from "./test-services.js";

const SITE = "images-school";
const RIVAL = "images-rival";
const NO_SUCH_EVENT = "00000000-0000-4000-8000-000000000000";
const COLUMNS = { banner: "bannerImageId", poster: "posterImageId" } as const;

describe("event pictures", () => {
  const database = new Database(TEST_ENV);
  let api: Awaited<ReturnType<typeof startApi>>;
  let owner: string;
  let eventId: string;
  let portrait: Blob;

  beforeAll(async () => {
    await createOrganization(database, SITE);
    await createOrganization(database, RIVAL);
    api = await startApi(4116);
    owner = await logInAs(api, "owner", SITE);
    const texts = ["title", "tagline", "description", "venue"].flatMap((name) => [
      [`${name}Bn`, "মেলা"],
      [`${name}En`, "Fair"],
    ]);
    const body = {
      ...Object.fromEntries(texts),
      slug: "fair",
      startsAt: "2099-01-01T10:00:00+06:00",
      endsAt: "2099-01-01T18:00:00+06:00",
      registrationClosesAt: "2098-12-25T23:59:00+06:00",
    };
    const created = await api.send("POST", "/staff/events", { site: SITE, cookie: owner, body });
    eventId = ((await created.json()) as Event).id;
    const pixels = { width: 2000, height: 3000, channels: 3, background: "#0f5c46" } as const;
    const file = await sharp({ create: pixels }).png().toBuffer();
    portrait = new Blob([new Uint8Array(file)], { type: "image/png" });
  });
  afterAll(async () => {
    await api.stop();
    await database.onApplicationShutdown();
  });

  const change = (
    method: string,
    kind: string,
    { id = eventId, cookie = owner, site = SITE, body = undefined as Blob | undefined } = {},
  ) => api.send(method, `/staff/events/${id}/images/${kind}`, { site, cookie, body });
  const readImageId = async (kind: EventImageKind) => {
    const response = await api.send("GET", `/staff/events/${eventId}`, {
      site: SITE,
      cookie: owner,
    });
    return ((await response.json()) as Event)[COLUMNS[kind]];
  };
  const readImage = (imageId: string | null) =>
    api.send("GET", `/images/${imageId}`, { site: SITE });

  it.each([
    ["banner", { width: 1600, height: 800 }],
    ["poster", { width: 1067, height: 1600 }],
  ] as const)("shows everyone the %s in the right shape", async (kind, size) => {
    expect((await change("PUT", kind, { body: portrait })).status).toBe(204);
    const image = await readImage(await readImageId(kind));
    expect(await sharp(await image.arrayBuffer()).metadata()).toMatchObject({
      format: "webp",
      ...size,
    });
  });

  it("replaces and removes one picture without touching the other", async () => {
    await change("PUT", "poster", { body: portrait });
    const poster = await readImageId("poster");
    await change("PUT", "banner", { body: portrait });
    const first = await readImageId("banner");
    await change("PUT", "banner", { body: portrait });
    expect((await readImage(first)).status).toBe(404);

    const second = await readImageId("banner");
    expect((await change("DELETE", "banner")).status).toBe(204);
    expect(await readImageId("banner")).toBeNull();
    expect((await readImage(second)).status).toBe(404);
    expect(await readImageId("poster")).toBe(poster);
    // Pressing twice does no harm.
    expect((await change("DELETE", "banner")).status).toBe(204);
  });

  it("keeps the old picture when the new file is broken", async () => {
    await change("PUT", "banner", { body: portrait });
    const before = await readImageId("banner");
    const body = new Blob(["<script>"], { type: "image/png" });
    const response = await change("PUT", "banner", { body });
    expect(await response.json()).toEqual({ code: "IMAGE_INVALID" });
    expect(await readImageId("banner")).toBe(before);
    expect((await readImage(before)).status).toBe(200);
  });

  it("refuses an unknown event, an unknown kind and everyone without permission", async () => {
    const body = portrait;
    expect((await change("PUT", "banner", { id: NO_SUCH_EVENT, body })).status).toBe(404);
    expect((await change("PUT", "video", { body })).status).toBe(400);
    expect((await change("PUT", "banner", { cookie: "", body })).status).toBe(401);
    const moderator = await logInAs(api, "moderator", SITE);
    expect((await change("PUT", "banner", { cookie: moderator, body })).status).toBe(403);
    expect((await change("DELETE", "banner", { cookie: moderator })).status).toBe(403);
    const rival = { cookie: await logInAs(api, "owner", RIVAL), site: RIVAL };
    expect((await change("PUT", "banner", { ...rival, body })).status).toBe(404);
    expect((await change("DELETE", "poster", rival)).status).toBe(404);
  });
});

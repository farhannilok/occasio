import type { Organization } from "@occasio/contracts";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Database } from "@/database/database.js";
import { startApi } from "./start-api.js";
import { createOrganization, logInAs } from "./test-organization.js";
import { TEST_ENV } from "./test-services.js";

const SITE = "settings-school";
const RIVAL = "settings-rival";
const PIXELS = { width: 900, height: 300, channels: 3, background: "#0f5c46" } as const;

const details = {
  nameBn: "আদর্শ স্কুল প্রাক্তন ছাত্র সমিতি",
  nameEn: "Model School Alumni Association",
  shortNameBn: "আদর্শ",
  shortNameEn: "MSAA",
  contactPhone: "০১৭১১-২২৩৩৪৪",
  contactEmail: "Hello@Example.com",
};

const toFile = (content: Buffer | string, type = "image/png") =>
  new Blob([typeof content === "string" ? content : new Uint8Array(content)], { type });

describe("organization settings", () => {
  const database = new Database(TEST_ENV);
  let api: Awaited<ReturnType<typeof startApi>>;
  let owner: string;
  let moderator: string;
  let picture: Buffer;

  beforeAll(async () => {
    await createOrganization(database, SITE);
    await createOrganization(database, RIVAL);
    api = await startApi(4108);
    owner = await logInAs(api, "owner", SITE);
    moderator = await logInAs(api, "moderator", SITE);
    picture = await sharp({ create: PIXELS })
      .withExif({ IFD0: { Copyright: "hidden-note" } })
      .png()
      .toBuffer();
  });
  afterAll(async () => {
    await api.stop();
    await database.onApplicationShutdown();
  });

  const change = (method: string, path: string, body?: object, cookie = owner) =>
    api.send(method, `/staff/organization${path}`, { site: SITE, cookie, body });
  const readOrganization = async () =>
    (await (await api.send("GET", "/organization", { site: SITE })).json()) as Organization;
  const readImage = (imageId: string | null, site = SITE) =>
    api.send("GET", `/images/${imageId}`, { site });

  it("changes the names and contact details that visitors see", async () => {
    expect((await change("PUT", "", details)).status).toBe(204);
    expect(await readOrganization()).toMatchObject({
      ...details,
      contactPhone: "+8801711223344",
      contactEmail: "hello@example.com",
    });
  });

  it("never lets an organization change its own address", async () => {
    await change("PUT", "", { ...details, slug: "stolen" });
    expect((await readOrganization()).slug).toBe(SITE);
  });

  it("redraws a logo as a small WebP without the hidden data", async () => {
    expect((await change("PUT", "/logo", toFile(picture))).status).toBe(204);
    const image = await readImage((await readOrganization()).logoImageId);
    expect(image.headers.get("content-type")).toBe("image/webp");
    const metadata = await sharp(await image.arrayBuffer()).metadata();
    expect(metadata).toMatchObject({ format: "webp", width: 512 });
    expect(metadata.exif).toBeUndefined();
  });

  it("replaces and removes a logo, and deletes the old file each time", async () => {
    await change("PUT", "/logo", toFile(picture));
    const first = (await readOrganization()).logoImageId;
    await change("PUT", "/logo", toFile(picture));
    const second = (await readOrganization()).logoImageId;
    expect(second).not.toBe(first);
    expect((await readImage(first)).status).toBe(404);

    expect((await change("DELETE", "/logo")).status).toBe(204);
    expect((await readOrganization()).logoImageId).toBeNull();
    expect((await readImage(second)).status).toBe(404);
  });

  it("does not open an image at another organization's address", async () => {
    await change("PUT", "/logo", toFile(picture));
    const { logoImageId } = await readOrganization();
    expect((await readImage(logoImageId)).status).toBe(200);
    expect((await readImage(logoImageId, RIVAL)).status).toBe(404);
  });

  const svg = '<svg xmlns="http://www.w3.org/2000/svg" width="9" height="9"><script/></svg>';
  it.each([
    ["an SVG", () => toFile(svg, "image/svg+xml")],
    ["an SVG that claims to be a PNG", () => toFile(svg)],
    ["a web page that claims to be a PNG", () => toFile("<script>alert(1)</script>")],
    ["half a picture", () => toFile(picture.subarray(0, picture.length / 2))],
    ["an empty file", () => toFile("")],
  ])("refuses %s", async (_name, createFile) => {
    const response = await change("PUT", "/logo", createFile());
    expect(await response.json()).toEqual({ code: "IMAGE_INVALID" });
  });

  it("refuses a small file that unpacks into an enormous picture", async () => {
    const enormous = { ...PIXELS, width: 8000, height: 8000 };
    const bomb = await sharp({ create: enormous }).png().toBuffer();
    expect(bomb.length).toBeLessThan(1024 * 1024);
    expect(await (await change("PUT", "/logo", toFile(bomb))).json()).toEqual({
      code: "IMAGE_INVALID",
    });
  });

  it("refuses a file over 5 MB", async () => {
    const response = await change("PUT", "/logo", toFile(Buffer.alloc(5 * 1024 * 1024 + 1)));
    expect(await response.json()).toEqual({ code: "IMAGE_TOO_LARGE" });
  });

  it("is closed to staff without the permission, and to strangers", async () => {
    for (const [cookie, status] of [
      [moderator, 403],
      ["", 401],
    ] as const) {
      expect((await change("PUT", "", details, cookie)).status).toBe(status);
      expect((await change("PUT", "/logo", toFile(picture), cookie)).status).toBe(status);
      expect((await change("DELETE", "/logo", undefined, cookie)).status).toBe(status);
    }
  });
});

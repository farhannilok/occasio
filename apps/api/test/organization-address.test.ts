import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Database } from "@/database/database.js";
import { organizations } from "@/database/schema.js";
import { startApi, TEST_ROOT_DOMAIN } from "./start-api.js";
import { TEST_ENV } from "./test-services.js";

describe("finding the organization from the web address", () => {
  const database = new Database(TEST_ENV);
  let api: Awaited<ReturnType<typeof startApi>>;

  beforeAll(async () => {
    await database.forPlatform((transaction) =>
      transaction.insert(organizations).values([
        {
          slug: "green-school",
          nameBn: "সবুজ স্কুল",
          nameEn: "Green School",
          shortNameBn: "সবুজ স্কুল",
          shortNameEn: "Green School",
        },
        {
          slug: "blue-club",
          nameBn: "নীল ক্লাব",
          nameEn: "Blue Club",
          shortNameBn: "নীল ক্লাব",
          shortNameEn: "Blue Club",
        },
        {
          slug: "paused",
          nameBn: "বন্ধ",
          nameEn: "Paused",
          shortNameBn: "বন্ধ",
          shortNameEn: "Paused",
          status: "suspended",
        },
      ]),
    );
    api = await startApi(4103);
  });
  afterAll(async () => {
    await api.stop();
    await database.onApplicationShutdown();
  });

  /** Our proxy passes on the address the visitor typed in this header. */
  function visit(address: string, path = "/organization") {
    return fetch(`${api.url}${path}`, { headers: { "X-Forwarded-Host": address } });
  }

  it.each([
    [`green-school.${TEST_ROOT_DOMAIN}`, "Green School"],
    [`blue-club.${TEST_ROOT_DOMAIN}`, "Blue Club"],
    [`GREEN-SCHOOL.${TEST_ROOT_DOMAIN}:3000`, "Green School"],
  ])("opens %s as %s", async (address, nameEn) => {
    const response = await visit(address);
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ nameEn });
  });

  it("shares only the public details", async () => {
    const response = await visit(`green-school.${TEST_ROOT_DOMAIN}`);
    expect(await response.json()).toEqual({
      slug: "green-school",
      nameBn: "সবুজ স্কুল",
      nameEn: "Green School",
      shortNameBn: "সবুজ স্কুল",
      shortNameEn: "Green School",
      logoImageId: null,
      contactPhone: null,
      contactEmail: null,
    });
  });

  it.each([
    ["an unknown organization", `nobody.${TEST_ROOT_DOMAIN}`],
    ["a suspended organization", `paused.${TEST_ROOT_DOMAIN}`],
    ["the main address", TEST_ROOT_DOMAIN],
    ["our own admin address", `admin.${TEST_ROOT_DOMAIN}`],
    ["an extra level", `x.green-school.${TEST_ROOT_DOMAIN}`],
    ["a look-alike domain", `green-school.${TEST_ROOT_DOMAIN}.evil.com`],
    ["a domain that only ends the same", `green-school.not${TEST_ROOT_DOMAIN}`],
    ["an attempt at SQL injection", `green-school' or '1'='1.${TEST_ROOT_DOMAIN}`],
  ])("gives the same empty answer for %s", async (_description, address) => {
    const response = await visit(address);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ code: "ORGANIZATION_UNAVAILABLE" });
  });

  it("stays healthy on any address, so hosting checks keep working", async () => {
    expect((await visit("anything", "/health")).status).toBe(200);
  });
});

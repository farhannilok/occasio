import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Database } from "@/database/database.js";
import { organizations, staffMembers } from "@/database/schema.js";
import { hashPassword } from "@/login/password-hash.js";
import { startApi, TEST_ROOT_DOMAIN } from "./start-api.js";
import { TEST_ENV } from "./test-services.js";

const PASSWORD = "blue-mango-42";
const PHONE = "+8801811000001";
const EMAIL = "rahim@lake.test";
const WRONG = { code: "CREDENTIALS_INCORRECT" };

interface Visit {
  site?: string;
  origin?: string | null;
  cookie?: string;
  ip?: string;
  body?: object;
}

describe("staff login", () => {
  const database = new Database(TEST_ENV);
  let api: Awaited<ReturnType<typeof startApi>>;

  beforeAll(async () => {
    const passwordHash = await hashPassword(PASSWORD);
    await database.forPlatform(async (transaction) => {
      const rows = await transaction
        .insert(organizations)
        .values([
          { slug: "lake", nameBn: "লেক", nameEn: "Lake" },
          { slug: "hill", nameBn: "হিল", nameEn: "Hill" },
        ])
        .returning();
      const person = { name: "Rahim", phone: PHONE, email: EMAIL, passwordHash };
      await transaction.insert(staffMembers).values(
        rows.map((row) => ({
          ...person,
          organizationId: row.id,
          role: "moderator" as const,
          permissions: ["registrations.view" as const],
        })),
      );
    });
    api = await startApi(4104);
  });
  afterAll(async () => {
    await api.stop();
    await database.onApplicationShutdown();
  });

  function send(method: string, path: string, visit: Visit = {}) {
    const address = `${visit.site ?? "lake"}.${TEST_ROOT_DOMAIN}`;
    const origin = visit.origin === undefined ? `https://${address}` : visit.origin;
    return fetch(`${api.url}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-Forwarded-Host": address,
        "X-Forwarded-For": visit.ip ?? "203.0.113.1",
        ...(origin && { Origin: origin }),
        ...(visit.cookie && { Cookie: visit.cookie }),
      },
      body: visit.body && JSON.stringify(visit.body),
    });
  }

  const logIn = (identifier: string, password = PASSWORD, visit: Visit = {}) =>
    send("POST", "/staff/login", { ...visit, body: { identifier, password } });

  async function logInForCookie(): Promise<string> {
    const response = await logIn(PHONE);
    return response.headers.get("set-cookie")?.split(";")[0] ?? "";
  }

  it.each([PHONE, "০১৮১১-০০০০০১", "Rahim@Lake.test"])(
    "lets staff in with %s",
    async (identifier) => {
      const response = await logIn(identifier);
      expect(response.status).toBe(200);
      expect(await response.json()).toEqual({
        id: expect.any(String),
        name: "Rahim",
        phone: PHONE,
        email: EMAIL,
        role: "moderator",
        permissions: ["registrations.view"],
      });
    },
  );

  it("keeps the session cookie away from scripts and other addresses", async () => {
    const cookie = (await logIn(PHONE)).headers.get("set-cookie") ?? "";
    expect(cookie).toContain("HttpOnly");
    expect(cookie).toContain("SameSite=Lax");
    expect(cookie).not.toContain("Domain");
  });

  it("answers a wrong password and an unknown person the same way", async () => {
    const wrongPassword = await logIn(PHONE, "wrong", { ip: "203.0.113.2" });
    const unknownPerson = await logIn("01999999999", PASSWORD, { ip: "203.0.113.2" });
    expect(wrongPassword.status).toBe(unknownPerson.status);
    expect(await wrongPassword.json()).toEqual(WRONG);
    expect(await unknownPerson.json()).toEqual(WRONG);
  });

  it("locks after five wrong tries, even for the right password", async () => {
    const visit = { ip: "203.0.113.3" };
    for (let index = 0; index < 5; index++) await logIn(PHONE, "wrong", visit);
    const response = await logIn(PHONE, PASSWORD, visit);
    expect(response.status).toBe(429);
    expect(await response.json()).toEqual({
      code: "ACCOUNT_LOCKED",
      retryAfterSeconds: expect.any(Number),
    });
  });

  it("remembers who is logged in, until they log out", async () => {
    const cookie = await logInForCookie();
    const me = await send("GET", "/staff/me", { cookie });
    expect(await me.json()).toMatchObject({ name: "Rahim" });

    expect((await send("POST", "/staff/logout", { cookie })).status).toBe(204);
    // The old cookie is dead on the server, not just forgotten by the browser.
    expect((await send("GET", "/staff/me", { cookie })).status).toBe(401);
  });

  it("does not accept a login from another organization", async () => {
    const cookie = await logInForCookie();
    expect((await send("GET", "/staff/me", { cookie, site: "hill" })).status).toBe(401);
  });

  it.each([undefined, "occasio_staff=made-up"])("refuses the cookie %s", async (cookie) => {
    const response = await send("GET", "/staff/me", { cookie });
    expect(await response.json()).toEqual({ code: "UNAUTHENTICATED" });
  });

  it.each(["https://evil.com", `https://hill.${TEST_ROOT_DOMAIN}`, "null", null])(
    "refuses a login sent from the site %s",
    async (origin) => {
      expect((await logIn(PHONE, PASSWORD, { origin })).status).toBe(403);
    },
  );

  it.each([{}, { identifier: PHONE }, { identifier: { $ne: null }, password: PASSWORD }])(
    "refuses the malformed login %j",
    async (body) => {
      expect((await send("POST", "/staff/login", { body })).status).toBe(400);
    },
  );

  // Last, because it switches the test person off.
  it("ends access immediately when someone is switched off", async () => {
    const cookie = await logInForCookie();
    const [lake] = await database.forPlatform((transaction) =>
      transaction.select().from(organizations).where(eq(organizations.slug, "lake")),
    );
    await database.forOrganization(lake?.id ?? "", (transaction) =>
      transaction.update(staffMembers).set({ isActive: false }),
    );
    expect((await send("GET", "/staff/me", { cookie })).status).toBe(401);
    expect(await (await logIn(PHONE)).json()).toEqual(WRONG);
  });
});

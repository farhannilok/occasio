import type { CreatedOrganization, ListedOrganization, PlatformAdmin } from "@occasio/contracts";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Database } from "@/database/database.js";
import {
  guests,
  organizations,
  platformActivityLog,
  platformAdmins,
  registrations,
  staffMembers,
} from "@/database/schema.js";
import { PlatformAdminService } from "@/platform/platform-admin.service.js";
import { readCookie, startApi } from "./start-api.js";
import { createOrganization, logInAs } from "./test-organization.js";
import { TEST_ENV } from "./test-services.js";

const SITE = "admin";
const SCHOOL = "platform-school";
const TEMPORARY_PASSWORD = "K7QM-3XRT-9PAD";
const PASSWORD = "quiet-river-88";

describe("the master admin", () => {
  const database = new Database(TEST_ENV);
  const adminService = new PlatformAdminService(database);
  let api: Awaited<ReturnType<typeof startApi>>;
  let admin: string;
  let count = 0;

  beforeAll(async () => {
    await createOrganization(database, SCHOOL);
    api = await startApi(4117);
    admin = await createAdmin("main@occasio.test");
  });
  afterAll(async () => {
    await api.stop();
    await database.onApplicationShutdown();
  });

  const send = (method: string, path: string, cookie?: string, body?: object, site = SITE) =>
    api.send(method, path, { site, cookie, body });
  const readCode = async (response: Response) => ((await response.json()) as { code: string }).code;
  const logIn = (email: string, password: string, ip?: string) =>
    api.send("POST", "/platform/login", { site: SITE, body: { email, password }, ip });
  const changePassword = (cookie: string, currentPassword: string, newPassword = PASSWORD) =>
    send("PUT", "/platform/me/password", cookie, { currentPassword, newPassword });

  /** Someone who has already chosen their own password. Returns their cookie. */
  async function createAdmin(email: string): Promise<string> {
    await adminService.saveWithPassword("Test Admin", email, TEMPORARY_PASSWORD);
    const early = readCookie(await logIn(email, TEMPORARY_PASSWORD));
    return readCookie(await changePassword(early, TEMPORARY_PASSWORD));
  }
  function newOrganization(changes: object = {}) {
    count += 1;
    return {
      slug: `new-school-${count}`,
      nameBn: "নতুন স্কুল",
      nameEn: "New School",
      shortNameBn: "নতুন",
      shortNameEn: "New",
      owner: { name: "Head Teacher", phone: "01811000001", email: "Head@School.test" },
      ...changes,
    };
  }
  const list = async () =>
    (await (await send("GET", "/platform/organizations", admin)).json()) as ListedOrganization[];

  it("logs in with an email, and opens nothing before the first password is replaced", async () => {
    const email = "first@occasio.test";
    await adminService.saveWithPassword("First", email, TEMPORARY_PASSWORD);
    const login = await logIn(" First@Occasio.test ", TEMPORARY_PASSWORD);
    expect(login.status).toBe(200);
    expect((await login.json()) as PlatformAdmin).toEqual({
      id: expect.any(String),
      name: "First",
      email,
      mustChangePassword: true,
    });

    const early = readCookie(login);
    expect(await readCode(await send("GET", "/platform/organizations", early))).toBe(
      "PASSWORD_CHANGE_NEEDED",
    );
    expect(await readCode(await changePassword(early, "wrong-one-1"))).toBe("PASSWORD_INCORRECT");
    expect((await changePassword(early, TEMPORARY_PASSWORD, "password1")).status).toBe(400);

    const cookie = readCookie(await changePassword(early, TEMPORARY_PASSWORD));
    expect((await send("GET", "/platform/organizations", cookie)).status).toBe(200);
    expect((await send("GET", "/platform/me", early)).status).toBe(401);
  });

  it("sets a cookie that scripts cannot read and that ends within hours", async () => {
    const header = (await logIn("main@occasio.test", PASSWORD)).headers.get("set-cookie") ?? "";
    expect(header).toContain("HttpOnly");
    expect(header).toContain("Max-Age=14400");
  });

  it("locks after repeated wrong passwords, even for the right one", async () => {
    const email = "locked@occasio.test";
    const ip = "203.0.113.70";
    await createAdmin(email);
    const codes = [];
    for (let attempt = 0; attempt < 5; attempt += 1) {
      codes.push(await readCode(await logIn(email, "wrong-one-1", ip)));
    }
    expect(codes.at(0)).toBe("CREDENTIALS_INCORRECT");
    expect(codes.at(-1)).toBe("ACCOUNT_LOCKED");
    expect((await logIn(email, PASSWORD, ip)).status).toBe(429);
  });

  it("says the same about an unknown email as about a wrong password", async () => {
    const unknown = await logIn("nobody@occasio.test", PASSWORD, "203.0.113.71");
    expect(unknown.status).toBe(401);
    expect(await readCode(unknown)).toBe("CREDENTIALS_INCORRECT");
  });

  it("ends the login on logout, on a new password and when switched off", async () => {
    const leaving = readCookie(await logIn("main@occasio.test", PASSWORD));
    expect((await send("POST", "/platform/logout", leaving)).status).toBe(204);
    expect((await send("GET", "/platform/me", leaving)).status).toBe(401);

    const reset = await createAdmin("reset@occasio.test");
    await adminService.saveWithPassword("Reset", "reset@occasio.test", TEMPORARY_PASSWORD);
    expect((await send("GET", "/platform/me", reset)).status).toBe(401);
    expect((await logIn("reset@occasio.test", PASSWORD)).status).toBe(401);

    const off = await createAdmin("off@occasio.test");
    await database.forPlatform((transaction) =>
      transaction
        .update(platformAdmins)
        .set({ isActive: false })
        .where(eq(platformAdmins.email, "off@occasio.test")),
    );
    expect((await send("GET", "/platform/me", off)).status).toBe(401);
    expect((await logIn("off@occasio.test", PASSWORD)).status).toBe(401);
  });

  it("does not exist at the address of an organization, even with a valid login", async () => {
    for (const site of [SCHOOL, "unknown", "www"]) {
      const responses = [
        await send("GET", "/platform/organizations", admin, undefined, site),
        await send("POST", "/platform/organizations", admin, newOrganization(), site),
        await send(
          "POST",
          "/platform/login",
          undefined,
          { email: "main@occasio.test", password: PASSWORD },
          site,
        ),
      ];
      expect(responses.map((response) => response.status)).toEqual([404, 404, 404]);
    }
  });

  it("keeps the logins of staff and the Occasio team apart", async () => {
    const owner = await logInAs(api, "owner", SCHOOL);
    const ownerToken = owner.split("=")[1];
    for (const cookie of [owner, `occasio_platform=${ownerToken}`]) {
      expect((await send("GET", "/platform/organizations", cookie)).status).toBe(401);
    }
    const adminToken = admin.split("=")[1];
    for (const cookie of [admin, `occasio_staff=${adminToken}`]) {
      expect((await send("GET", "/staff/me", cookie, undefined, SCHOOL)).status).toBe(401);
    }
    expect((await send("GET", "/organization", admin)).status).toBe(404);
  });

  it("refuses changes that another site sends", async () => {
    const response = await api.send("POST", "/platform/organizations", {
      site: SITE,
      cookie: admin,
      origin: `https://${SCHOOL}.occasio.test`,
      body: newOrganization(),
    });
    expect(response.status).toBe(403);
  });

  it("creates an organization that works at once, with an owner who can log in", async () => {
    const details = newOrganization();
    const response = await send("POST", "/platform/organizations", admin, details);
    expect(response.status).toBe(201);
    const { organizationId, temporaryPassword } = (await response.json()) as CreatedOrganization;

    expect((await send("GET", "/organization", undefined, undefined, details.slug)).status).toBe(
      200,
    );
    const login = await send(
      "POST",
      "/staff/login",
      undefined,
      { identifier: "head@school.test", password: temporaryPassword },
      details.slug,
    );
    expect(await login.json()).toMatchObject({
      role: "owner",
      phone: "+8801811000001",
      mustChangePassword: true,
      permissions: expect.arrayContaining(["staff.manage", "organization.manage"]),
    });

    expect((await list()).at(0)).toEqual({
      id: organizationId,
      slug: details.slug,
      nameBn: "নতুন স্কুল",
      nameEn: "New School",
      status: "active",
      ownerName: "Head Teacher",
      eventCount: 0,
      registrationCount: 0,
      createdAt: expect.any(String),
    });
    const [entry] = await database.forPlatform((transaction) =>
      transaction
        .select()
        .from(platformActivityLog)
        .where(eq(platformActivityLog.organizationId, organizationId)),
    );
    expect(entry).toMatchObject({
      action: "organization.created",
      details: { slug: details.slug },
    });
    expect(JSON.stringify(entry)).not.toContain(temporaryPassword);
  });

  it("creates only one of two organizations that ask for the same address", async () => {
    const details = newOrganization();
    const responses = await Promise.all([
      send("POST", "/platform/organizations", admin, details),
      send("POST", "/platform/organizations", admin, details),
    ]);
    expect(responses.map((response) => response.status).toSorted()).toEqual([201, 409]);
    const refused = responses.find((response) => response.status === 409);
    expect(refused && (await readCode(refused))).toBe("SLUG_TAKEN");
    expect((await list()).filter(({ slug }) => slug === details.slug)).toHaveLength(1);
  });

  it.each([
    ["a reserved address", { slug: "admin" }],
    ["an address with capitals", { slug: "New-School" }],
    ["no name", { nameBn: " " }],
    ["no owner", { owner: undefined }],
    ["a wrong phone number", { owner: { name: "A", phone: "123", email: "a@school.test" } }],
  ])("refuses %s", async (_name, changes) => {
    const response = await send("POST", "/platform/organizations", admin, newOrganization(changes));
    expect(response.status).toBe(400);
    expect(await readCode(response)).toBe("VALIDATION_FAILED");
  });

  it("asks for a login", async () => {
    expect((await send("GET", "/platform/organizations")).status).toBe(401);
    expect(
      (await send("POST", "/platform/organizations", undefined, newOrganization())).status,
    ).toBe(401);
  });
});

describe("what each database account can reach", () => {
  const database = new Database(TEST_ENV);
  afterAll(() => database.onApplicationShutdown());
  const denied = expect.objectContaining({
    cause: expect.objectContaining({ message: expect.stringContaining("permission denied") }),
  });

  it("hides the Occasio team from the part that serves organizations", async () => {
    const [organization] = await database.forPlatform((transaction) =>
      transaction.select({ id: organizations.id }).from(organizations).limit(1),
    );
    const id = organization?.id ?? "";
    for (const table of [platformAdmins, platformActivityLog]) {
      await expect(
        database.forOrganization(id, (transaction) => transaction.select().from(table)),
      ).rejects.toEqual(denied);
    }
  });

  it("hides guests, registration details and password hashes from the master admin", async () => {
    for (const table of [guests, registrations, staffMembers]) {
      await expect(
        database.forPlatform((transaction) => transaction.select().from(table)),
      ).rejects.toEqual(denied);
    }
  });

  it("never lets the log be rewritten", async () => {
    await expect(
      database.forPlatform((transaction) => transaction.delete(platformActivityLog)),
    ).rejects.toEqual(denied);
    await expect(
      database.forPlatform((transaction) =>
        transaction.update(platformActivityLog).set({ action: "nothing" }),
      ),
    ).rejects.toEqual(denied);
  });
});

import type {
  CreatedOrganization,
  ListedOrganization,
  ManagedOrganization,
  PlatformAdmin,
  TemporaryPassword,
} from "@occasio/contracts";
import { and, eq } from "drizzle-orm";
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
      recentRegistrationCount: 0,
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

  describe("one organization", () => {
    /** A new organization whose owner has already chosen their own password. */
    async function createReady() {
      const details = newOrganization();
      const response = await send("POST", "/platform/organizations", admin, details);
      const { organizationId, temporaryPassword } = (await response.json()) as CreatedOrganization;
      const site = details.slug;
      const logInOwner = (identifier: string, password: string, ip?: string) =>
        api.send("POST", "/staff/login", { site, ip, body: { identifier, password } });
      const early = readCookie(await logInOwner("01811000001", temporaryPassword));
      const changed = await send(
        "PUT",
        "/staff/me/password",
        early,
        { currentPassword: temporaryPassword, newPassword: PASSWORD },
        site,
      );
      const path = `/platform/organizations/${organizationId}`;
      const read = async () =>
        (await (await send("GET", path, admin)).json()) as ManagedOrganization;
      return { organizationId, site, path, logInOwner, read, owner: readCookie(changed) };
    }
    const readActions = async (organizationId: string) =>
      (
        await database.forPlatform((transaction) =>
          transaction
            .select()
            .from(platformActivityLog)
            .where(eq(platformActivityLog.organizationId, organizationId))
            .orderBy(platformActivityLog.createdAt),
        )
      ).map(({ action }) => action);

    it("closes a suspended site at once for guests and staff, and opens it again", async () => {
      const { organizationId, site, path, owner, read } = await createReady();
      const visit = async () => [
        (await send("GET", "/organization", undefined, undefined, site)).status,
        (await send("GET", "/staff/me", owner, undefined, site)).status,
      ];
      expect(await visit()).toEqual([200, 200]);

      // The second press changes nothing and is not logged again.
      for (const _press of [1, 2]) {
        const response = await send("PUT", `${path}/status`, admin, { status: "suspended" });
        expect(response.status).toBe(204);
      }
      expect(await visit()).toEqual([404, 404]);
      expect((await read()).status).toBe("suspended");

      await send("PUT", `${path}/status`, admin, { status: "active" });
      expect(await visit()).toEqual([200, 200]);
      expect(await readActions(organizationId)).toEqual([
        "organization.created",
        "organization.suspended",
        "organization.reactivated",
      ]);
    });

    it("gives the owner a new password, which ends old logins and opens the lock", async () => {
      const { site, path, owner, logInOwner, read } = await createReady();
      const ip = "203.0.113.72";
      for (let attempt = 0; attempt < 5; attempt += 1) {
        await logInOwner("01811000001", "wrong-one-1", ip);
      }
      expect((await read()).owner).toMatchObject({
        isLoginLocked: true,
        mustChangePassword: false,
      });

      const response = await send("POST", `${path}/owner/password`, admin);
      expect(response.status).toBe(201);
      const { temporaryPassword } = (await response.json()) as TemporaryPassword;
      expect((await send("GET", "/staff/me", owner, undefined, site)).status).toBe(401);
      expect((await read()).owner).toMatchObject({
        isLoginLocked: false,
        mustChangePassword: true,
      });
      expect((await logInOwner("01811000001", PASSWORD, ip)).status).toBe(401);
      expect((await logInOwner("01811000001", temporaryPassword, ip)).status).toBe(200);
    });

    it("corrects the owner's details, and never copies them into the log", async () => {
      const { organizationId, path, logInOwner, read } = await createReady();
      const details = { name: "New Head", phone: "01811000002", email: "Head@School.test" };
      expect((await send("PUT", `${path}/owner`, admin, details)).status).toBe(204);
      expect((await read()).owner).toMatchObject({ name: "New Head", phone: "+8801811000002" });
      expect((await logInOwner("01811000002", PASSWORD)).status).toBe(200);
      expect((await logInOwner("01811000001", PASSWORD)).status).toBe(401);

      const entries = await database.forPlatform((transaction) =>
        transaction
          .select()
          .from(platformActivityLog)
          .where(eq(platformActivityLog.organizationId, organizationId)),
      );
      const entry = entries.find(({ action }) => action === "owner.updated");
      expect(entry?.details).toEqual({ changed: ["name", "phone"] });
    });

    it("refuses a phone number or email that a colleague uses", async () => {
      const { organizationId, path } = await createReady();
      await database.forPlatform((transaction) =>
        transaction.insert(staffMembers).values({
          organizationId,
          name: "Colleague",
          phone: "+8801811000009",
          email: "colleague@school.test",
          role: "gate",
          permissions: [],
          passwordHash: "not-a-real-hash",
        }),
      );
      const own = { name: "Head", phone: "01811000001", email: "head@school.test" };
      const change = async (changes: object) =>
        readCode(await send("PUT", `${path}/owner`, admin, { ...own, ...changes }));
      expect(await change({ phone: "01811000009" })).toBe("PHONE_TAKEN");
      expect(await change({ email: "colleague@school.test" })).toBe("EMAIL_TAKEN");
      expect(await change({ phone: "12" })).toBe("VALIDATION_FAILED");
    });

    it("answers clearly for an organization that does not exist, and without a login", async () => {
      const requests = [
        ["GET", "", undefined],
        ["PUT", "/status", { status: "suspended" }],
        ["PUT", "/owner", { name: "A", phone: "01811000001", email: "a@school.test" }],
        ["POST", "/owner/password", undefined],
      ] as const;
      const { path } = await createReady();
      const unknown = "/platform/organizations/00000000-0000-4000-8000-000000000000";
      for (const [method, part, body] of requests) {
        expect((await send(method, unknown + part, admin, body)).status).toBe(404);
        expect((await send(method, path + part, undefined, body)).status).toBe(401);
        expect((await send(method, path + part, admin, body, SCHOOL)).status).toBe(404);
      }
      expect((await send("GET", "/platform/organizations/not-an-id", admin)).status).toBe(400);
      expect((await send("PUT", `${path}/status`, admin, { status: "gone" })).status).toBe(400);
    });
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

  it("lets the master admin change owners, but no other staff", async () => {
    const organizationId = await createOrganization(database, "policy-school");
    const change = (role: "owner" | "admin") =>
      database.forPlatform((transaction) =>
        transaction
          .update(staffMembers)
          .set({ name: "Changed" })
          .where(and(eq(staffMembers.organizationId, organizationId), eq(staffMembers.role, role)))
          .returning({ id: staffMembers.id }),
      );
    expect(await change("admin")).toEqual([]);
    expect(await change("owner")).toHaveLength(1);
    await expect(
      database.forPlatform((transaction) =>
        transaction.update(staffMembers).set({ role: "owner" }),
      ),
    ).rejects.toEqual(denied);
  });
});

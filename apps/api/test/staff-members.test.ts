import type { StaffMember, StaffProfile, TemporaryPassword } from "@occasio/contracts";
import { DEFAULT_PERMISSIONS } from "@occasio/contracts";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Database } from "@/database/database.js";
import { activityLog, staffMembers } from "@/database/schema.js";
import { readCookie, startApi } from "./start-api.js";
import { createOrganization, logInAs } from "./test-organization.js";
import { TEST_ENV } from "./test-services.js";

const SITE = "staff-school";
const RIVAL = "staff-rival";
const NEW_PASSWORD = "quiet-river-88";

describe("staff accounts", () => {
  const database = new Database(TEST_ENV);
  let api: Awaited<ReturnType<typeof startApi>>;
  let organizationId: string;
  let owner: string;
  let admin: string;
  let count = 0;

  beforeAll(async () => {
    organizationId = await createOrganization(database, SITE);
    await createOrganization(database, RIVAL);
    api = await startApi(4115);
    owner = await logInAs(api, "owner", SITE);
    admin = await logInAs(api, "admin", SITE);
  });
  afterAll(async () => {
    await api.stop();
    await database.onApplicationShutdown();
  });

  const send = (method: string, path: string, cookie: string, body?: object, site = SITE) =>
    api.send(method, path, { site, cookie, body });
  const readCode = async (response: Response) => ((await response.json()) as { code: string }).code;
  const newDetails = (changes: object = {}) => {
    count += 1;
    return {
      name: `Person ${count}`,
      phone: `0181100${String(count).padStart(4, "0")}`,
      email: `person${count}@${SITE}.test`,
      role: "gate",
      permissions: DEFAULT_PERMISSIONS.gate,
      ...changes,
    };
  };
  async function create(changes: object = {}, cookie = owner) {
    const details = newDetails(changes);
    const response = await send("POST", "/staff/members", cookie, details);
    expect(response.status).toBe(201);
    return { details, ...((await response.json()) as TemporaryPassword) };
  }
  const logIn = (identifier: string, password: string, ip?: string) =>
    api.send("POST", "/staff/login", { site: SITE, body: { identifier, password }, ip });
  const changePassword = (cookie: string, currentPassword: string, newPassword = NEW_PASSWORD) =>
    send("PUT", "/staff/me/password", cookie, { currentPassword, newPassword });
  /** Someone who has already chosen their own password. */
  async function createReady(changes: object = {}) {
    const person = await create(changes);
    const login = readCookie(await logIn(person.details.phone, person.temporaryPassword));
    const cookie = readCookie(await changePassword(login, person.temporaryPassword));
    return { ...person, cookie };
  }
  const idOf = async (role: string) => {
    const [row] = await database.forOrganization(organizationId, (transaction) =>
      transaction
        .select()
        .from(staffMembers)
        .where(eq(staffMembers.email, `${role}@${SITE}.test`)),
    );
    return row?.id ?? "";
  };

  it("opens nothing until the person has chosen their own password", async () => {
    const { details, temporaryPassword } = await create();
    const login = await logIn(details.phone, temporaryPassword);
    expect((await login.json()) as StaffProfile).toMatchObject({ mustChangePassword: true });
    const early = readCookie(login);
    expect(await readCode(await send("GET", "/staff/events", early))).toBe(
      "PASSWORD_CHANGE_NEEDED",
    );
    expect((await send("GET", "/staff/me", early)).status).toBe(200);

    expect(await readCode(await changePassword(early, "wrong-one-1"))).toBe("PASSWORD_INCORRECT");
    for (const refused of ["password1", temporaryPassword]) {
      expect((await changePassword(early, temporaryPassword, refused)).status).toBe(400);
    }
    const changed = await changePassword(early, temporaryPassword);
    expect(changed.status).toBe(200);
    expect((await send("GET", "/staff/events", readCookie(changed))).status).toBe(200);
    // The login from before the change has ended, and so has the temporary password.
    expect((await send("GET", "/staff/me", early)).status).toBe(401);
    expect((await logIn(details.phone, temporaryPassword)).status).toBe(401);
    expect((await logIn(details.email, NEW_PASSWORD)).status).toBe(200);
  });

  it("lists everyone without anything secret", async () => {
    const response = await send("GET", "/staff/members", admin);
    const text = await response.text();
    expect(text).not.toMatch(/hash|loginVersion/i);
    const members = JSON.parse(text) as StaffMember[];
    const canBeManaged = (role: string) =>
      members.find(({ email }) => email === `${role}@${SITE}.test`)?.canBeManaged;
    expect(canBeManaged("owner")).toBe(false);
    expect(canBeManaged("admin")).toBe(false);
    expect(canBeManaged("moderator")).toBe(true);
  });

  it("switches permissions on and off at once", async () => {
    const { cookie, details, memberId } = await createReady();
    expect((await send("GET", "/staff/registrations", cookie)).status).toBe(403);
    const change = { ...details, permissions: ["registrations.view"] };
    expect((await send("PUT", `/staff/members/${memberId}`, admin, change)).status).toBe(204);
    expect((await send("GET", "/staff/registrations", cookie)).status).toBe(200);
  });

  it("ends the logins of someone who is switched off, for good", async () => {
    const { cookie, details, memberId } = await createReady();
    const setActive = (isActive: boolean) =>
      send("PUT", `/staff/members/${memberId}/status`, owner, { isActive });
    expect((await setActive(false)).status).toBe(204);
    expect((await send("GET", "/staff/me", cookie)).status).toBe(401);
    expect((await logIn(details.phone, NEW_PASSWORD)).status).toBe(401);
    await setActive(true);
    expect((await send("GET", "/staff/me", cookie)).status).toBe(401);
    expect((await logIn(details.phone, NEW_PASSWORD)).status).toBe(200);
  });

  it("replaces a forgotten password and ends the old logins", async () => {
    const { cookie, details, memberId } = await createReady();
    const response = await send("POST", `/staff/members/${memberId}/password`, owner);
    const { temporaryPassword } = (await response.json()) as TemporaryPassword;
    expect((await send("GET", "/staff/me", cookie)).status).toBe(401);
    expect((await logIn(details.phone, NEW_PASSWORD)).status).toBe(401);
    expect((await logIn(details.phone, temporaryPassword)).status).toBe(200);
  });

  it("shows a locked login and unlocks it", async () => {
    const { details, memberId } = await createReady();
    const ip = "198.51.100.77";
    for (let index = 0; index < 5; index++) await logIn(details.phone, "wrong-one-1", ip);
    expect(await readCode(await logIn(details.phone, NEW_PASSWORD, ip))).toBe("ACCOUNT_LOCKED");
    const isLocked = async () =>
      ((await (await send("GET", `/staff/members/${memberId}`, admin)).json()) as StaffMember)
        .isLoginLocked;
    expect(await isLocked()).toBe(true);
    expect((await send("POST", `/staff/members/${memberId}/unlock`, admin)).status).toBe(204);
    expect(await isLocked()).toBe(false);
    expect((await logIn(details.phone, NEW_PASSWORD, ip)).status).toBe(200);
  });

  it("says whether the phone or the email is taken", async () => {
    const { details } = await create();
    const add = (changes: object) => send("POST", "/staff/members", owner, newDetails(changes));
    expect(await readCode(await add({ phone: details.phone }))).toBe("PHONE_TAKEN");
    expect(await readCode(await add({ email: details.email.toUpperCase() }))).toBe("EMAIL_TAKEN");
    const other = await create();
    const change = { ...other.details, phone: details.phone };
    const response = await send("PUT", `/staff/members/${other.memberId}`, owner, change);
    expect(await readCode(response)).toBe("PHONE_TAKEN");
  });

  it("gives nobody a way to gain power", async () => {
    // May manage staff, but not see payments.
    const limited = await createReady({
      role: "moderator",
      permissions: ["staff.manage", "tickets.check_in"],
    });
    const add = (changes: object) =>
      send("POST", "/staff/members", limited.cookie, newDetails(changes));
    expect((await add({ permissions: ["payments.view"] })).status).toBe(403);
    expect((await add({ role: "owner" })).status).toBe(400);
    expect((await add({})).status).toBe(201);

    const attempts = async (memberId: string) => {
      const path = `/staff/members/${memberId}`;
      const responses = [
        await send("PUT", path, limited.cookie, newDetails()),
        await send("PUT", `${path}/status`, limited.cookie, { isActive: false }),
        await send("POST", `${path}/password`, limited.cookie),
      ];
      return responses.map((response) => response.status);
    };
    const refused = [403, 403, 403];
    expect(await attempts(await idOf("owner"))).toEqual(refused);
    expect(await attempts(await idOf("admin"))).toEqual(refused);
    // Not even their own account.
    expect(await attempts(limited.memberId)).toEqual(refused);
  });

  it("stays closed to staff without the permission, and to other organizations", async () => {
    const { details, memberId } = await create();
    const gate = await logInAs(api, "gate", SITE);
    expect((await send("GET", "/staff/members", gate)).status).toBe(403);
    expect((await send("POST", "/staff/members", gate, newDetails())).status).toBe(403);

    const rival = await logInAs(api, "owner", RIVAL);
    const asRival = (method: string, path: string, body?: object) =>
      send(method, `/staff/members/${memberId}${path}`, rival, body, RIVAL);
    expect((await asRival("GET", "")).status).toBe(404);
    expect((await asRival("PUT", "", details)).status).toBe(404);
    expect((await asRival("POST", "/password")).status).toBe(404);
    expect((await asRival("POST", "/unlock")).status).toBe(404);
  });

  it("writes down who changed what, without passwords", async () => {
    const { memberId, temporaryPassword } = await create();
    await send("POST", `/staff/members/${memberId}/password`, admin);
    const log = await database.forOrganization(organizationId, (transaction) =>
      transaction.select().from(activityLog).where(eq(activityLog.subjectId, memberId)),
    );
    expect(log.map(({ action }) => action).sort()).toEqual([
      "staff.created",
      "staff.password_reset",
    ]);
    expect(JSON.stringify(log)).not.toContain(temporaryPassword);
  });
});

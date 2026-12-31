import type { GuestProfile, LoginCodeChallenge } from "@occasio/contracts";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Database } from "@/database/database.js";
import { guests, organizations } from "@/database/schema.js";
import { readCookie, startApi, type Visit } from "./start-api.js";
import { TEST_ENV } from "./test-services.js";

const WRONG = { code: "CODE_INCORRECT" };
const EMAIL = "karim@river.test";

describe("guest login", () => {
  const database = new Database(TEST_ENV);
  let api: Awaited<ReturnType<typeof startApi>>;

  beforeAll(async () => {
    await database.forPlatform((transaction) =>
      transaction.insert(organizations).values([
        { slug: "river", nameBn: "নদী", nameEn: "River", shortNameBn: "নদী", shortNameEn: "River" },
        {
          slug: "forest",
          nameBn: "বন",
          nameEn: "Forest",
          shortNameBn: "বন",
          shortNameEn: "Forest",
        },
      ]),
    );
    api = await startApi(4105, { SHOW_LOGIN_CODES: "true" });
  });
  afterAll(async () => {
    await api.stop();
    await database.onApplicationShutdown();
  });

  // Every test uses its own phone and address, because the limits remember both.
  const requestCode = (identifier: string, ip: string) =>
    api.send("POST", "/guest/login-code", { site: "river", ip, body: { identifier } });

  async function receiveCode(identifier: string, ip: string): Promise<LoginCodeChallenge> {
    const response = await requestCode(identifier, ip);
    expect(response.status).toBe(200);
    return (await response.json()) as LoginCodeChallenge;
  }

  const enterCode = (
    challenge: LoginCodeChallenge,
    code: string | undefined,
    visit: Partial<Visit> = {},
  ) =>
    api.send("POST", "/guest/login", {
      site: "river",
      ...visit,
      body: { challengeId: challenge.challengeId, code },
    });

  const wrongCodeFor = (challenge: LoginCodeChallenge) =>
    challenge.demoCode === "000000" ? "111111" : "000000";

  it("creates an account at the first login and finds it again at the next", async () => {
    const first = await receiveCode("01911000001", "198.51.100.1");
    const firstReply = await enterCode(first, first.demoCode);
    const guest = (await firstReply.json()) as GuestProfile;
    expect(guest).toMatchObject({
      id: expect.any(String),
      name: null,
      phone: "+8801911000001",
      email: null,
    });

    const second = await receiveCode("০১৯১১০০০০০১", "198.51.100.2");
    const again = (await (await enterCode(second, second.demoCode)).json()) as GuestProfile;
    expect(again.id).toBe(guest.id);
  });

  it("stays logged in here only, until logging out", async () => {
    const challenge = await receiveCode("01911000002", "198.51.100.3");
    const cookie = readCookie(await enterCode(challenge, challenge.demoCode));
    const readMe = (site: string, path = "/guest/me") => api.send("GET", path, { site, cookie });

    expect((await readMe("river")).status).toBe(200);
    expect((await readMe("forest")).status).toBe(401);
    await api.send("POST", "/guest/logout", { site: "river", cookie });
    expect((await readMe("river")).status).toBe(401);
  });

  it("never treats a guest as staff", async () => {
    const challenge = await receiveCode("01911000003", "198.51.100.4");
    const cookie = readCookie(await enterCode(challenge, challenge.demoCode));
    const asStaff = cookie.replace("occasio_guest", "occasio_staff");
    const response = await api.send("GET", "/staff/me", { site: "river", cookie: asStaff });
    expect(response.status).toBe(401);
  });

  it("accepts a code once, even when it arrives twice together", async () => {
    const challenge = await receiveCode("01911000004", "198.51.100.5");
    const replies = await Promise.all([
      enterCode(challenge, challenge.demoCode),
      enterCode(challenge, challenge.demoCode),
    ]);
    expect(replies.map((reply) => reply.status).sort()).toEqual([200, 401]);
  });

  it("refuses a code at another organization", async () => {
    const challenge = await receiveCode("01911000005", "198.51.100.6");
    const response = await enterCode(challenge, challenge.demoCode, { site: "forest" });
    expect(await response.json()).toEqual(WRONG);
  });

  it("locks after five wrong codes", async () => {
    const ip = "198.51.100.7";
    const challenge = await receiveCode("01911000006", ip);
    for (let index = 0; index < 5; index++) {
      await enterCode(challenge, wrongCodeFor(challenge), { ip });
    }
    const response = await enterCode(challenge, challenge.demoCode, { ip });
    expect(await response.json()).toMatchObject({ code: "ACCOUNT_LOCKED" });
  });

  it("gives up on a code after five tries, even from different places", async () => {
    const challenge = await receiveCode("01911000007", "198.51.100.8");
    for (let index = 0; index < 5; index++) {
      await enterCode(challenge, wrongCodeFor(challenge), { ip: `198.51.101.${index}` });
    }
    const response = await enterCode(challenge, challenge.demoCode, { ip: "198.51.102.1" });
    expect(await response.json()).toEqual(WRONG);
  });

  it("makes people wait a minute before another code", async () => {
    await receiveCode("01911000008", "198.51.100.9");
    const response = await requestCode("01911000008", "198.51.100.9");
    expect(response.status).toBe(429);
    const { code, retryAfterSeconds } = (await response.json()) as Record<string, unknown>;
    expect(code).toBe("TOO_MANY_REQUESTS");
    expect(retryAfterSeconds).toBeGreaterThan(50);
  });

  it("protects one phone from being flooded from many places", async () => {
    const statuses: number[] = [];
    for (let index = 0; index < 11; index++) {
      statuses.push((await requestCode("01911000009", `198.51.103.${index}`)).status);
    }
    expect(statuses.filter((status) => status === 200)).toHaveLength(10);
    expect(statuses.at(-1)).toBe(429);
  });

  it("lets a guest in by an email they have proved is theirs", async () => {
    const [river] = await database.forPlatform((transaction) =>
      transaction.select().from(organizations).where(eq(organizations.slug, "river")),
    );
    const organizationId = river?.id ?? "";
    await database.forOrganization(organizationId, (transaction) =>
      transaction.insert(guests).values({ organizationId, phone: "+8801911000010", email: EMAIL }),
    );
    const challenge = await receiveCode(EMAIL, "198.51.100.10");
    const response = await enterCode(challenge, challenge.demoCode);
    expect(await response.json()).toMatchObject({ phone: "+8801911000010", email: EMAIL });
  });

  it("sends nothing to an unknown email, and does not say so", async () => {
    const challenge = await receiveCode("nobody@river.test", "198.51.100.11");
    expect(challenge).toEqual({ challengeId: expect.any(String), expiresInSeconds: 300 });
    expect(await (await enterCode(challenge, "123456")).json()).toEqual(WRONG);
  });
});

describe("guest login without demo codes", () => {
  it("never puts the code in the reply", async () => {
    const api = await startApi(4106);
    const body = { identifier: "01911000011" };
    const response = await api.send("POST", "/guest/login-code", { site: "river", body });
    expect(await response.json()).toEqual({ code: "INTERNAL_ERROR" });
    await api.stop();
  });
});

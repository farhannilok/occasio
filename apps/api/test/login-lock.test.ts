import { afterAll, beforeEach, describe, expect, it, vi } from "vitest";
import { type LoginAttempt, LoginLock } from "@/login/login-lock.js";
import { RedisConnection } from "@/redis/redis-connection.js";
import { TEST_ENV } from "./test-services.js";

const attempt: LoginAttempt = {
  organizationId: "adsn",
  identifier: "+8801711223344",
  ip: "203.0.113.7",
};
/** Emptied before every test, so it must not be the one other tests are using. */
const EMPTIED_REDIS_URL = "redis://127.0.0.1:6390/2";
const LOCKED = "ACCOUNT_LOCKED";
const WRONG = "CREDENTIALS_INCORRECT";

describe("LoginLock", () => {
  const redis = new RedisConnection({ ...TEST_ENV, REDIS_URL: EMPTIED_REDIS_URL });
  const loginLock = new LoginLock(redis);

  beforeEach(() => redis.flushdb());
  afterAll(() => redis.disconnect());

  /** Returns the error a wrong password gets: its code, and the wait if locked. */
  async function tryWrong(change: Partial<LoginAttempt> = {}) {
    try {
      await loginLock.attempt({ ...attempt, ...change }, WRONG, async () => null);
    } catch (error) {
      return (error as { getResponse: () => object }).getResponse();
    }
    throw new Error("A wrong password was accepted");
  }

  const tryRight = (change: Partial<LoginAttempt> = {}) =>
    loginLock.attempt({ ...attempt, ...change }, WRONG, async () => "welcome");

  async function repeatWrong(times: number, change?: (index: number) => Partial<LoginAttempt>) {
    for (let index = 0; index < times; index++) await tryWrong(change?.(index));
  }

  /** Stands in for waiting: removes the locks and keeps the counts, as time would. */
  async function letLocksPass() {
    const locks = await redis.keys("login:lock:*");
    if (locks.length > 0) await redis.del(...locks);
  }

  it("locks on the fifth wrong try and says how long to wait", async () => {
    for (let index = 0; index < 4; index++) expect(await tryWrong()).toEqual({ code: WRONG });
    expect(await tryWrong()).toEqual({ code: LOCKED, retryAfterSeconds: 60 });
  });

  it("refuses even the right password while locked, without checking it", async () => {
    await repeatWrong(5);
    const verify = vi.fn(async () => "welcome");
    await expect(loginLock.attempt(attempt, WRONG, verify)).rejects.toThrow();
    expect(verify).not.toHaveBeenCalled();
  });

  it("waits longer each time: 1 minute, 5 minutes, 30 minutes, then a day", async () => {
    const waits: unknown[] = [];
    for (let round = 0; round < 5; round++) {
      await repeatWrong(4);
      waits.push(await tryWrong());
      await letLocksPass();
    }
    expect(waits).toEqual(
      [60, 300, 1800, 86_400, 86_400].map((retryAfterSeconds) => ({
        code: LOCKED,
        retryAfterSeconds,
      })),
    );
  });

  it("starts again from zero after a correct login", async () => {
    await repeatWrong(4);
    expect(await tryRight()).toBe("welcome");
    await repeatWrong(4);
    expect(await tryRight()).toBe("welcome");
  });

  it("lets the fifth try in when it is right", async () => {
    await repeatWrong(4);
    await tryRight();
    expect(await tryRight()).toBe("welcome");
  });

  it("checks only five of a hundred guesses sent at the same moment", async () => {
    const verify = vi.fn(async () => null);
    const guesses = Array.from({ length: 100 }, () => loginLock.attempt(attempt, WRONG, verify));
    await Promise.allSettled(guesses);
    expect(verify).toHaveBeenCalledTimes(5);
  });

  it("does not let a stranger lock the owner out", async () => {
    await repeatWrong(5);
    expect(await tryRight({ ip: "198.51.100.20" })).toBe("welcome");
  });

  it("keeps the same person separate in each organization", async () => {
    await repeatWrong(5);
    expect(await tryRight({ organizationId: "rival" })).toBe("welcome");
  });

  it("stops many computers guessing one account together", async () => {
    await repeatWrong(49, (index) => ({ ip: `10.0.0.${index}` }));
    expect(await tryWrong({ ip: "10.0.1.1" })).toEqual({ code: LOCKED, retryAfterSeconds: 900 });
  });

  it("stops one computer trying many accounts, even if it logs in to its own", async () => {
    await repeatWrong(60, (index) => ({ identifier: `person-${index}` }));
    await tryRight({ identifier: "attacker" });
    await repeatWrong(39, (index) => ({ identifier: `other-${index}` }));
    expect(await tryWrong({ identifier: "last" })).toEqual({
      code: LOCKED,
      retryAfterSeconds: 900,
    });
  });

  it("can be unlocked by a colleague, for one account only", async () => {
    const other = { identifier: "+8801811223344" };
    expect(await loginLock.isLocked(attempt)).toBe(false);
    await repeatWrong(5);
    await repeatWrong(5, () => other);
    expect(await loginLock.isLocked(attempt)).toBe(true);

    await loginLock.unlock(attempt);
    expect(await loginLock.isLocked(attempt)).toBe(false);
    expect(await tryRight()).toBe("welcome");
    await expect(tryRight(other)).rejects.toThrow();
  });

  it("still counts wrong tries after an unlock", async () => {
    await repeatWrong(5);
    await loginLock.unlock(attempt);
    for (let index = 0; index < 4; index++) expect(await tryWrong()).toEqual({ code: WRONG });
    expect(await tryWrong()).toEqual({ code: LOCKED, retryAfterSeconds: 60 });
  });

  it("stores no readable phone number", async () => {
    await tryWrong();
    expect((await redis.keys("*")).join()).not.toContain("1711223344");
  });
});

import { createHash, randomUUID } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type { ErrorCode } from "@occasio/contracts";
import { ApiException } from "@/errors/api-exception.js";
import { RedisConnection } from "@/redis/redis-connection.js";
import { networkAddress } from "./network-address.js";

const MINUTE = 60;
const DAY = 24 * 60 * MINUTE;

interface Account {
  organizationId: string;
  /** The phone number or email that was typed. */
  identifier: string;
}

export interface LoginAttempt extends Account {
  ip: string;
}

/**
 * Three limits count at the same time, each for a different attack:
 *
 * - person:     someone guessing one account from one place. This is the limit people
 *               notice, and it gets longer each time.
 * - account:    many computers guessing one account together.
 * - connection: one computer trying many accounts.
 *
 * The last two are deliberately loose. Anyone could trigger "account" to annoy its
 * owner, and Bangladeshi mobile networks put many customers behind one address.
 */
const LIMITS = [
  { name: "person", triesPerLock: 5, lockSeconds: [MINUTE, 5 * MINUTE, 30 * MINUTE, DAY] },
  { name: "account", triesPerLock: 50, lockSeconds: [15 * MINUTE] },
  { name: "connection", triesPerLock: 100, lockSeconds: [15 * MINUTE] },
] as const;

/**
 * Counts the attempt before the password is checked, in one step that nothing can
 * interrupt. Counting afterwards would let a thousand guesses sent at the same moment
 * all pass before the first one is recorded.
 *
 * Returns the seconds left when already locked, then the lock started by each limit.
 */
const START_ATTEMPT = `
  for i = 1, #KEYS, 2 do
    local secondsLeft = redis.call('TTL', KEYS[i + 1])
    if secondsLeft > 0 then return { secondsLeft } end
  end

  local result = { 0 }
  for i = 1, #KEYS, 2 do
    local limit = cjson.decode(ARGV[(i + 1) / 2])
    local tries = redis.call('INCR', KEYS[i])
    redis.call('EXPIRE', KEYS[i], ${DAY})
    local lockSeconds = 0
    if tries % limit.triesPerLock == 0 then
      local stage = math.min(tries / limit.triesPerLock, #limit.lockSeconds)
      lockSeconds = limit.lockSeconds[stage]
      redis.call('SET', KEYS[i + 1], 1, 'EX', lockSeconds)
    end
    table.insert(result, lockSeconds)
  end
  return result
`;

/** Takes back one counted attempt, because a correct login is not a wrong try. */
const FORGET_ATTEMPT = `
  if redis.call('EXISTS', KEYS[1]) == 1 then redis.call('DECR', KEYS[1]) end
`;

@Injectable()
export class LoginLock {
  constructor(@Inject(RedisConnection) private readonly redis: RedisConnection) {}

  /**
   * Every login goes through here. "verify" returns null when the password or code is
   * wrong, and is not even called while the login is locked.
   */
  async attempt<Result>(
    attempt: LoginAttempt,
    wrongCode: ErrorCode,
    verify: () => Promise<Result | null>,
  ): Promise<Result> {
    const keys = await this.keysFor(attempt);
    const [secondsLeft = 0, ...startedLocks] = (await this.redis.eval(
      START_ATTEMPT,
      keys.length * 2,
      ...keys.flatMap((key) => [key.tries, key.lock]),
      ...LIMITS.map((limit) => JSON.stringify(limit)),
    )) as number[];
    if (secondsLeft > 0) throw new ApiException("ACCOUNT_LOCKED", secondsLeft);

    const result = await verify();
    if (result === null) {
      const lockSeconds = Math.max(...startedLocks);
      const [person = 0, account = 0] = startedLocks;
      await this.markLocked(attempt, Math.max(person, account));
      throw lockSeconds > 0
        ? new ApiException("ACCOUNT_LOCKED", lockSeconds)
        : new ApiException(wrongCode);
    }

    await this.forget(keys, startedLocks);
    return result;
  }

  /** True while the account is locked, for one place or for everyone. */
  async isLocked(account: Account): Promise<boolean> {
    return (await this.redis.exists(accountKey("locked", account))) === 1;
  }

  /** Lets the person try again at once, from everywhere. */
  async unlock(account: Account): Promise<void> {
    // The locks are spread over many keys that cannot be listed from here. With a new
    // value in their names, the old ones are never looked at again and expire.
    await this.redis.set(accountKey("fresh-start", account), randomUUID(), "EX", 2 * DAY);
    await this.redis.del(accountKey("locked", account));
  }

  /** Only tells colleagues about the lock. The lock itself does not depend on it. */
  private async markLocked(account: Account, seconds: number): Promise<void> {
    if (seconds === 0) return;
    const key = accountKey("locked", account);
    await this.redis.set(key, 1, "EX", seconds, "NX");
    // Keeps the longest one when several places are locked.
    await this.redis.expire(key, seconds, "GT");
  }

  private async forget(keys: LimitKeys[], startedLocks: number[]): Promise<void> {
    const [person, ...shared] = keys;
    if (person) await this.redis.del(person.tries, person.lock);

    // The shared limits lose only this one attempt. Clearing them would let an attacker
    // start afresh by logging in to an account of their own.
    for (const key of shared) await this.redis.eval(FORGET_ATTEMPT, 1, key.tries);
    const ownLocks = keys.filter((_key, index) => startedLocks[index]).map((key) => key.lock);
    if (ownLocks.length > 0) await this.redis.del(...ownLocks);
  }

  private async keysFor({ organizationId, identifier, ip }: LoginAttempt): Promise<LimitKeys[]> {
    const freshStart = await this.redis.get(
      accountKey("fresh-start", { organizationId, identifier }),
    );
    const account = [organizationId, identifier, ...(freshStart ? [freshStart] : [])];
    const network = networkAddress(ip);
    const subjects = {
      person: [...account, network],
      account,
      connection: [network],
    };
    return LIMITS.map(({ name }) => {
      const subject = hashSubject(subjects[name]);
      return { tries: `login:tries:${name}:${subject}`, lock: `login:lock:${name}:${subject}` };
    });
  }
}

/** Hashed, so Redis never holds a readable list of who tried to log in. */
function hashSubject(parts: string[]): string {
  return createHash("sha256").update(parts.join("|")).digest("hex");
}

function accountKey(name: string, { organizationId, identifier }: Account): string {
  return `login:${name}:${hashSubject([organizationId, identifier])}`;
}

interface LimitKeys {
  tries: string;
  lock: string;
}

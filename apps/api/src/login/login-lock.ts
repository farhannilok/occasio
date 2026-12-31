import { createHash } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type { ErrorCode } from "@occasio/contracts";
import { ApiException } from "@/errors/api-exception.js";
import { RedisConnection } from "@/redis/redis-connection.js";
import { networkAddress } from "./network-address.js";

const MINUTE = 60;
const DAY = 24 * 60 * MINUTE;

export interface LoginAttempt {
  organizationId: string;
  /** The phone number or email that was typed. */
  identifier: string;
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
    const keys = this.keysFor(attempt);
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
      throw lockSeconds > 0
        ? new ApiException("ACCOUNT_LOCKED", lockSeconds)
        : new ApiException(wrongCode);
    }

    await this.forget(keys, startedLocks);
    return result;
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

  private keysFor({ organizationId, identifier, ip }: LoginAttempt): LimitKeys[] {
    const network = networkAddress(ip);
    const subjects = {
      person: [organizationId, identifier, network],
      account: [organizationId, identifier],
      connection: [network],
    };
    return LIMITS.map(({ name }) => {
      // Hashed, so Redis never holds a readable list of who tried to log in.
      const subject = createHash("sha256").update(subjects[name].join("|")).digest("hex");
      return { tries: `login:tries:${name}:${subject}`, lock: `login:lock:${name}:${subject}` };
    });
  }
}

interface LimitKeys {
  tries: string;
  lock: string;
}

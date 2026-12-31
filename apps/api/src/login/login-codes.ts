import { randomInt, randomUUID } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type { LoginCodeChallenge, VerifyLoginCode } from "@occasio/contracts";
import { z } from "zod";
import { ENV, type Env } from "@/config/env.js";
import { ApiException } from "@/errors/api-exception.js";
import { RedisConnection } from "@/redis/redis-connection.js";
import { type LoginAttempt, LoginLock } from "./login-lock.js";
import { networkAddress } from "./network-address.js";
import { RateLimit } from "./rate-limit.js";

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const CODE_SECONDS = 5 * MINUTE;
const MAX_TRIES_PER_CODE = 5;

const challengeSchema = z.object({
  organizationId: z.uuid(),
  identifier: z.string(),
  code: z.string(),
});

/** One-time codes for guests, who have no password. */
@Injectable()
export class LoginCodes {
  constructor(
    @Inject(ENV) private readonly env: Env,
    @Inject(RedisConnection) private readonly redis: RedisConnection,
    @Inject(RateLimit) private readonly rateLimit: RateLimit,
    @Inject(LoginLock) private readonly loginLock: LoginLock,
  ) {}

  /**
   * "canReceive" is false for an email that belongs to nobody. Everything still happens
   * as usual except the sending, so the reply does not reveal who has an account.
   */
  async send(request: LoginAttempt, canReceive: boolean): Promise<LoginCodeChallenge> {
    await this.limitSending(request);

    const challengeId = randomUUID();
    const code = randomInt(1_000_000).toString().padStart(6, "0");
    const { organizationId, identifier } = request;
    const challenge = JSON.stringify({ organizationId, identifier, code });
    await this.redis.set(challengeKey(challengeId), challenge, "EX", CODE_SECONDS);

    const reply = { challengeId, expiresInSeconds: CODE_SECONDS };
    if (!canReceive) return reply;
    // The SMS service goes here. Until then only the demo can log guests in.
    if (!this.env.SHOW_LOGIN_CODES) throw new Error("No SMS service is connected yet");
    return { ...reply, demoCode: code };
  }

  /** Returns the phone number or email that the code proves, and uses the code up. */
  async verify({ challengeId, code }: VerifyLoginCode, from: Omit<LoginAttempt, "identifier">) {
    const stored = await this.redis.get(challengeKey(challengeId));
    const challenge = stored && challengeSchema.parse(JSON.parse(stored));
    if (!challenge || challenge.organizationId !== from.organizationId) {
      throw new ApiException("CODE_INCORRECT");
    }

    const { identifier } = challenge;
    return this.loginLock.attempt({ ...from, identifier }, "CODE_INCORRECT", async () => {
      const isCorrect = (await this.hasTriesLeft(challengeId)) && code === challenge.code;
      // Redis deletes a key only once. If the same code arrives twice together, one wins.
      const isFirstUse = isCorrect && (await this.redis.del(challengeKey(challengeId))) === 1;
      return isFirstUse ? identifier : null;
    });
  }

  /** The login lock counts per connection. This stops one code being tried from many. */
  private async hasTriesLeft(challengeId: string): Promise<boolean> {
    const key = `login:code-tries:${challengeId}`;
    const tries = await this.redis.incr(key);
    await this.redis.expire(key, CODE_SECONDS);
    return tries <= MAX_TRIES_PER_CODE;
  }

  /** Every SMS costs money and rings someone's phone, so nobody may send them freely. */
  private async limitSending({ identifier, ip }: LoginAttempt): Promise<void> {
    const network = networkAddress(ip);
    const person = `${identifier}|${network}`;
    const limits = [
      { name: "login-code:again", subject: person, max: 1, windowSeconds: MINUTE },
      { name: "login-code:person", subject: person, max: 5, windowSeconds: HOUR },
      // Higher than the one above, so a stranger cannot easily use up the owner's share.
      { name: "login-code:identifier", subject: identifier, max: 10, windowSeconds: HOUR },
      // Many mobile customers share one address, so this one stays loose.
      { name: "login-code:connection", subject: network, max: 100, windowSeconds: HOUR },
    ];
    for (const limit of limits) await this.rateLimit.use(limit);
  }
}

function challengeKey(challengeId: string): string {
  return `login:code:${challengeId}`;
}

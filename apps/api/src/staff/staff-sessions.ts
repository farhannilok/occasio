import { createHash, randomBytes } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type { Request, Response } from "express";
import { z } from "zod";
import { ENV, type Env } from "@/config/env.js";
import { RedisConnection } from "@/redis/redis-connection.js";

/** Long enough for a full event day, short enough that a forgotten computer logs out. */
const SESSION_SECONDS = 12 * 60 * 60;

const staffSessionSchema = z.object({ staffId: z.uuid(), organizationId: z.uuid() });
type StaffSession = z.infer<typeof staffSessionSchema>;

/**
 * The browser holds only a random token. Everything about the login stays on the server,
 * so it cannot be edited and can be ended at any moment.
 */
@Injectable()
export class StaffSessions {
  private readonly isSecure: boolean;
  private readonly cookieName: string;

  constructor(
    @Inject(ENV) env: Env,
    @Inject(RedisConnection) private readonly redis: RedisConnection,
  ) {
    this.isSecure = env.APP_ENV !== "development";
    // Browsers accept a "__Host-" cookie only over HTTPS and only for this exact
    // address, so one organization's site can never set or read another's.
    this.cookieName = this.isSecure ? "__Host-occasio_staff" : "occasio_staff";
  }

  async start(response: Response, session: StaffSession): Promise<void> {
    const token = randomBytes(32).toString("base64url");
    await this.redis.set(redisKey(token), JSON.stringify(session), "EX", SESSION_SECONDS);
    response.cookie(this.cookieName, token, {
      ...this.cookieOptions(),
      maxAge: SESSION_SECONDS * 1000,
    });
  }

  async read(request: Request): Promise<StaffSession | null> {
    const token = this.readToken(request);
    const stored = token && (await this.redis.get(redisKey(token)));
    return stored ? staffSessionSchema.parse(JSON.parse(stored)) : null;
  }

  async end(request: Request, response: Response): Promise<void> {
    const token = this.readToken(request);
    if (token) await this.redis.del(redisKey(token));
    response.clearCookie(this.cookieName, this.cookieOptions());
  }

  private readToken(request: Request): string | null {
    const token: unknown = request.cookies[this.cookieName];
    return typeof token === "string" ? token : null;
  }

  private cookieOptions() {
    // httpOnly keeps the token away from any script running on the page.
    return { httpOnly: true, secure: this.isSecure, sameSite: "lax", path: "/" } as const;
  }
}

/** Hashed, so someone who sees Redis still cannot use the sessions in it. */
function redisKey(token: string): string {
  return `session:staff:${createHash("sha256").update(token).digest("hex")}`;
}

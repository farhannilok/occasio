import { createHash, randomBytes } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import type { Request, Response } from "express";
import { z } from "zod";
import { ENV, type Env } from "@/config/env.js";
import { RedisConnection } from "@/redis/redis-connection.js";

const HOUR = 60 * 60;

/** Everyone has their own kind of session, so one can never pass for another. */
const SESSION_SECONDS = {
  // Long enough for a full event day, short enough that a forgotten computer logs out.
  staff: 12 * HOUR,
  // Reaches every organization, so it should not stay open overnight.
  platform: 4 * HOUR,
  // Guests come back weeks later to show their ticket.
  guest: 30 * 24 * HOUR,
};
type SessionKind = keyof typeof SESSION_SECONDS;

const sessionSchema = z.object({
  personId: z.uuid(),
  /** Null for the Occasio team, who belong to none. */
  organizationId: z.uuid().nullable(),
  /** Not used for guests. The login ends once their account has a higher one. */
  loginVersion: z.number().int().default(1),
});
type Session = z.infer<typeof sessionSchema>;
type NewSession = z.input<typeof sessionSchema>;

/**
 * The browser holds only a random token. Everything about the login stays on the server,
 * so it cannot be edited and can be ended at any moment.
 */
@Injectable()
export class Sessions {
  private readonly isSecure: boolean;

  constructor(
    @Inject(ENV) env: Env,
    @Inject(RedisConnection) private readonly redis: RedisConnection,
  ) {
    this.isSecure = env.APP_ENV !== "development";
  }

  async start(kind: SessionKind, response: Response, session: NewSession): Promise<void> {
    const token = randomBytes(32).toString("base64url");
    const seconds = SESSION_SECONDS[kind];
    await this.redis.set(redisKey(kind, token), JSON.stringify(session), "EX", seconds);
    response.cookie(this.cookieName(kind), token, {
      ...this.cookieOptions(),
      maxAge: seconds * 1000,
    });
  }

  /** Null when there is no login, or when it belongs to another organization. */
  async read(
    kind: SessionKind,
    request: Request & { organizationId?: string },
  ): Promise<Session | null> {
    const token = this.readToken(kind, request);
    const stored = token && (await this.redis.get(redisKey(kind, token)));
    if (!stored) return null;

    const session = sessionSchema.safeParse(JSON.parse(stored)).data;
    if (!session) return null;
    return session.organizationId === (request.organizationId ?? null) ? session : null;
  }

  async end(kind: SessionKind, request: Request, response: Response): Promise<void> {
    const token = this.readToken(kind, request);
    if (token) await this.redis.del(redisKey(kind, token));
    response.clearCookie(this.cookieName(kind), this.cookieOptions());
  }

  private readToken(kind: SessionKind, request: Request): string | null {
    const token: unknown = request.cookies[this.cookieName(kind)];
    return typeof token === "string" ? token : null;
  }

  private cookieName(kind: SessionKind): string {
    // Browsers accept a "__Host-" cookie only over HTTPS and only for this exact
    // address, so one organization's site can never set or read another's.
    return this.isSecure ? `__Host-occasio_${kind}` : `occasio_${kind}`;
  }

  private cookieOptions() {
    // httpOnly keeps the token away from any script running on the page.
    return { httpOnly: true, secure: this.isSecure, sameSite: "lax", path: "/" } as const;
  }
}

/** Hashed, so someone who sees Redis still cannot use the sessions in it. */
function redisKey(kind: SessionKind, token: string): string {
  return `session:${kind}:${createHash("sha256").update(token).digest("hex")}`;
}

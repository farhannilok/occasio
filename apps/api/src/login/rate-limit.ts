import { createHash } from "node:crypto";
import { Inject, Injectable } from "@nestjs/common";
import { ApiException } from "@/errors/api-exception.js";
import { RedisConnection } from "@/redis/redis-connection.js";

interface Limit {
  /** What is being limited, such as "login-code:phone". */
  name: string;
  /** Who is being limited, such as one phone number. */
  subject: string;
  max: number;
  windowSeconds: number;
}

/** Counts one use and returns the seconds to wait, or 0 when it is allowed. */
const COUNT_USE = `
  local uses = redis.call('INCR', KEYS[1])
  if uses == 1 then redis.call('EXPIRE', KEYS[1], ARGV[2]) end
  if uses <= tonumber(ARGV[1]) then return 0 end
  return redis.call('TTL', KEYS[1])
`;

@Injectable()
export class RateLimit {
  constructor(@Inject(RedisConnection) private readonly redis: RedisConnection) {}

  /** Throws TOO_MANY_REQUESTS once the limit is used up. */
  async use({ name, subject, max, windowSeconds }: Limit): Promise<void> {
    const key = `limit:${name}:${createHash("sha256").update(subject).digest("hex")}`;
    const waitSeconds = Number(await this.redis.eval(COUNT_USE, 1, key, max, windowSeconds));
    if (waitSeconds > 0) throw new ApiException("TOO_MANY_REQUESTS", waitSeconds);
  }
}

import { Inject, Injectable, type OnApplicationShutdown } from "@nestjs/common";
import { Redis } from "ioredis";
import { ENV, type Env } from "@/config/env.js";

@Injectable()
export class RedisConnection extends Redis implements OnApplicationShutdown {
  constructor(@Inject(ENV) env: Env) {
    // Fail quickly when Redis is down. Login then stops working rather than
    // continuing without its limits.
    super(env.REDIS_URL, { maxRetriesPerRequest: 2 });
  }

  onApplicationShutdown(): void {
    this.disconnect();
  }
}

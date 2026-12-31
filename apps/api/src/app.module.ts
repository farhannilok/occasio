import { Module } from "@nestjs/common";
import { APP_FILTER } from "@nestjs/core";
import { ENV, readEnv } from "@/config/env.js";
import { Database } from "@/database/database.js";
import { ApiExceptionFilter } from "@/errors/api-exception.filter.js";
import { HealthController } from "@/health/health.controller.js";
import { LoginLock } from "@/login/login-lock.js";
import { OrganizationController } from "@/organization/organization.controller.js";
import { RedisConnection } from "@/redis/redis-connection.js";

@Module({
  controllers: [HealthController, OrganizationController],
  providers: [
    { provide: ENV, useFactory: () => readEnv(process.env) },
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
    Database,
    RedisConnection,
    LoginLock,
  ],
})
export class AppModule {}

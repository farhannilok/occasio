import { Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { ENV, readEnv } from "@/config/env.js";
import { Database } from "@/database/database.js";
import { ApiExceptionFilter } from "@/errors/api-exception.filter.js";
import { HealthController } from "@/health/health.controller.js";
import { SameOriginGuard } from "@/http/same-origin.guard.js";
import { LoginLock } from "@/login/login-lock.js";
import { OrganizationController } from "@/organization/organization.controller.js";
import { RedisConnection } from "@/redis/redis-connection.js";
import { StaffController } from "@/staff/staff.controller.js";
import { StaffService } from "@/staff/staff.service.js";
import { StaffSessions } from "@/staff/staff-sessions.js";

@Module({
  controllers: [HealthController, OrganizationController, StaffController],
  providers: [
    { provide: ENV, useFactory: () => readEnv(process.env) },
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
    { provide: APP_GUARD, useClass: SameOriginGuard },
    Database,
    RedisConnection,
    LoginLock,
    StaffService,
    StaffSessions,
  ],
})
export class AppModule {}

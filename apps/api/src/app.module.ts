import { Module } from "@nestjs/common";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { ENV, readEnv } from "@/config/env.js";
import { Database } from "@/database/database.js";
import { ApiExceptionFilter } from "@/errors/api-exception.filter.js";
import { EventController } from "@/event/event.controller.js";
import { EventService } from "@/event/event.service.js";
import { EventImageService } from "@/event/event-image.service.js";
import { StaffEventController } from "@/event/staff-event.controller.js";
import { GateController } from "@/gate/gate.controller.js";
import { GateService } from "@/gate/gate.service.js";
import { GuestController } from "@/guest/guest.controller.js";
import { GuestService } from "@/guest/guest.service.js";
import { GuestPhotoService } from "@/guest/guest-photo.service.js";
import { HealthController } from "@/health/health.controller.js";
import { SameOriginGuard } from "@/http/same-origin.guard.js";
import { ImageController } from "@/image/image.controller.js";
import { ImageStorage } from "@/image/image-storage.js";
import { LoginCodes } from "@/login/login-codes.js";
import { LoginLock } from "@/login/login-lock.js";
import { RateLimit } from "@/login/rate-limit.js";
import { Sessions } from "@/login/sessions.js";
import { OrganizationController } from "@/organization/organization.controller.js";
import { OrganizationService } from "@/organization/organization.service.js";
import { StaffOrganizationController } from "@/organization/staff-organization.controller.js";
import { DemoPaymentController } from "@/payment/demo-payment.controller.js";
import { PaymentService } from "@/payment/payment.service.js";
import { PlatformAdminController } from "@/platform/platform-admin.controller.js";
import { PlatformAdminService } from "@/platform/platform-admin.service.js";
import { PlatformOrganizationController } from "@/platform/platform-organization.controller.js";
import { PlatformOrganizationService } from "@/platform/platform-organization.service.js";
import { RedisConnection } from "@/redis/redis-connection.js";
import { GuestListService } from "@/registration/guest-list.service.js";
import { RegistrationController } from "@/registration/registration.controller.js";
import { RegistrationService } from "@/registration/registration.service.js";
import { StaffRegistrationController } from "@/registration/staff-registration.controller.js";
import { StaffController } from "@/staff/staff.controller.js";
import { StaffService } from "@/staff/staff.service.js";
import { StaffMembersController } from "@/staff/staff-members.controller.js";
import { StaffMembersService } from "@/staff/staff-members.service.js";
import { StatisticsController } from "@/statistics/statistics.controller.js";
import { StatisticsService } from "@/statistics/statistics.service.js";

@Module({
  controllers: [
    HealthController,
    OrganizationController,
    StaffOrganizationController,
    ImageController,
    StaffController,
    StaffMembersController,
    GuestController,
    EventController,
    StaffEventController,
    RegistrationController,
    StaffRegistrationController,
    StatisticsController,
    GateController,
    DemoPaymentController,
    PlatformAdminController,
    PlatformOrganizationController,
  ],
  providers: [
    { provide: ENV, useFactory: () => readEnv(process.env) },
    { provide: APP_FILTER, useClass: ApiExceptionFilter },
    { provide: APP_GUARD, useClass: SameOriginGuard },
    Database,
    RedisConnection,
    LoginLock,
    StaffService,
    StaffMembersService,
    Sessions,
    RateLimit,
    LoginCodes,
    GuestService,
    GuestPhotoService,
    EventService,
    EventImageService,
    RegistrationService,
    GuestListService,
    StatisticsService,
    GateService,
    PaymentService,
    ImageStorage,
    OrganizationService,
    PlatformAdminService,
    PlatformOrganizationService,
  ],
})
export class AppModule {}

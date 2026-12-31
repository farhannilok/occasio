import { Body, Controller, Get, Inject, Post, UseGuards } from "@nestjs/common";
import {
  type CreatedOrganization,
  type CreateOrganization,
  createOrganizationSchema,
  type ListedOrganization,
  type PlatformAdmin,
} from "@occasio/contracts";
import { ZodPipe } from "@/http/zod-pipe.js";
import { RateLimit } from "@/login/rate-limit.js";
import { PlatformAddressGuard } from "./platform-address.guard.js";
import { CurrentAdmin, PlatformAdminGuard } from "./platform-admin.guard.js";
import { PlatformOrganizationService } from "./platform-organization.service.js";

@Controller("platform/organizations")
@UseGuards(PlatformAddressGuard, PlatformAdminGuard)
export class PlatformOrganizationController {
  constructor(
    @Inject(PlatformOrganizationService)
    private readonly organizationService: PlatformOrganizationService,
    @Inject(RateLimit) private readonly rateLimit: RateLimit,
  ) {}

  @Get()
  list(): Promise<ListedOrganization[]> {
    return this.organizationService.list();
  }

  @Post()
  async create(
    @CurrentAdmin() admin: PlatformAdmin,
    @Body(new ZodPipe(createOrganizationSchema)) input: CreateOrganization,
  ): Promise<CreatedOrganization> {
    // Limits the damage if a login is ever stolen.
    await this.rateLimit.use({
      name: "create-organization",
      subject: admin.id,
      max: 20,
      windowSeconds: 3600,
    });
    return this.organizationService.create(admin.id, input);
  }
}

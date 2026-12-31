import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Put,
  UseGuards,
} from "@nestjs/common";
import {
  type ChangeOrganizationStatus,
  type CreatedOrganization,
  type CreateOrganization,
  changeOrganizationStatusSchema,
  createOrganizationSchema,
  type ListedOrganization,
  type ManagedOrganization,
  type OwnerDetails,
  ownerDetailsSchema,
  type PlatformAdmin,
  type TemporaryPassword,
} from "@occasio/contracts";
import { z } from "zod";
import { ZodPipe } from "@/http/zod-pipe.js";
import { RateLimit } from "@/login/rate-limit.js";
import { PlatformAddressGuard } from "./platform-address.guard.js";
import { CurrentAdmin, PlatformAdminGuard } from "./platform-admin.guard.js";
import { PlatformOrganizationService } from "./platform-organization.service.js";

const ID = new ZodPipe(z.uuid());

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
    await this.limitUse("create-organization", admin);
    return this.organizationService.create(admin.id, input);
  }

  @Get(":organizationId")
  read(@Param("organizationId", ID) organizationId: string): Promise<ManagedOrganization> {
    return this.organizationService.read(organizationId);
  }

  @Put(":organizationId/status")
  @HttpCode(HttpStatus.NO_CONTENT)
  setStatus(
    @CurrentAdmin() admin: PlatformAdmin,
    @Param("organizationId", ID) organizationId: string,
    @Body(new ZodPipe(changeOrganizationStatusSchema)) input: ChangeOrganizationStatus,
  ): Promise<void> {
    return this.organizationService.setStatus(admin.id, organizationId, input);
  }

  @Put(":organizationId/owner")
  @HttpCode(HttpStatus.NO_CONTENT)
  updateOwner(
    @CurrentAdmin() admin: PlatformAdmin,
    @Param("organizationId", ID) organizationId: string,
    @Body(new ZodPipe(ownerDetailsSchema)) owner: OwnerDetails,
  ): Promise<void> {
    return this.organizationService.updateOwner(admin.id, organizationId, owner);
  }

  @Post(":organizationId/owner/password")
  async resetOwnerPassword(
    @CurrentAdmin() admin: PlatformAdmin,
    @Param("organizationId", ID) organizationId: string,
  ): Promise<TemporaryPassword> {
    await this.limitUse("reset-owner-password", admin);
    return this.organizationService.resetOwnerPassword(admin.id, organizationId);
  }

  /** Limits the damage if a login is ever stolen. */
  private limitUse(name: string, admin: PlatformAdmin): Promise<void> {
    return this.rateLimit.use({ name, subject: admin.id, max: 20, windowSeconds: 3600 });
  }
}

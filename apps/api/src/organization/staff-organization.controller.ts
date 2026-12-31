import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Inject,
  Put,
  Req,
  UseGuards,
} from "@nestjs/common";
import { type OrganizationDetails, organizationDetailsSchema } from "@occasio/contracts";
import type { Request } from "express";
import type { Actor } from "@/activity/activity-log.js";
import { ZodPipe } from "@/http/zod-pipe.js";
import { readImageBody } from "@/image/read-image-body.js";
import { CurrentActor, RequirePermission, StaffGuard } from "@/staff/staff.guard.js";
import { OrganizationGuard } from "./organization.guard.js";
import { OrganizationService } from "./organization.service.js";

@Controller("staff/organization")
@UseGuards(OrganizationGuard, StaffGuard)
export class StaffOrganizationController {
  constructor(
    @Inject(OrganizationService) private readonly organizationService: OrganizationService,
  ) {}

  @Put()
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission("organization.manage")
  update(
    @CurrentActor() actor: Actor,
    @Body(new ZodPipe(organizationDetailsSchema)) details: OrganizationDetails,
  ): Promise<void> {
    return this.organizationService.update(actor, details);
  }

  /** The request body is the picture itself. */
  @Put("logo")
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission("organization.manage")
  async setLogo(@CurrentActor() actor: Actor, @Req() request: Request): Promise<void> {
    await this.organizationService.setLogo(actor, await readImageBody(request));
  }

  @Delete("logo")
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission("organization.manage")
  removeLogo(@CurrentActor() actor: Actor): Promise<void> {
    return this.organizationService.removeLogo(actor);
  }
}

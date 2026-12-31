import {
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Query,
  StreamableFile,
  UseGuards,
} from "@nestjs/common";
import {
  type GuestList,
  type GuestListQuery,
  guestListQuerySchema,
  type StaffProfile,
  type StaffRegistration,
} from "@occasio/contracts";
import { z } from "zod";
import type { Actor } from "@/activity/activity-log.js";
import { GuestPhotoService } from "@/guest/guest-photo.service.js";
import { ZodPipe } from "@/http/zod-pipe.js";
import { OrganizationGuard, OrganizationId } from "@/organization/organization.guard.js";
import { CurrentActor, CurrentStaff, RequirePermission, StaffGuard } from "@/staff/staff.guard.js";
import { GuestListService } from "./guest-list.service.js";

const ID = new ZodPipe(z.uuid());

@Controller("staff/registrations")
@UseGuards(OrganizationGuard, StaffGuard)
export class StaffRegistrationController {
  constructor(
    @Inject(GuestListService) private readonly guestListService: GuestListService,
    @Inject(GuestPhotoService) private readonly guestPhotoService: GuestPhotoService,
  ) {}

  @Get()
  @RequirePermission("registrations.view")
  list(
    @OrganizationId() organizationId: string,
    @CurrentStaff() staff: StaffProfile,
    @Query(new ZodPipe(guestListQuerySchema)) query: GuestListQuery,
  ): Promise<GuestList> {
    return this.guestListService.list({ organizationId, staff }, query);
  }

  @Get(":registrationId")
  @RequirePermission("registrations.view")
  find(
    @OrganizationId() organizationId: string,
    @CurrentStaff() staff: StaffProfile,
    @Param("registrationId", ID) registrationId: string,
  ): Promise<StaffRegistration> {
    return this.guestListService.find({ organizationId, staff }, registrationId);
  }

  @Get(":registrationId/photo")
  @RequirePermission("registrations.view")
  @Header("Cache-Control", "private, no-store")
  async readPhoto(
    @OrganizationId() organizationId: string,
    @CurrentStaff() staff: StaffProfile,
    @Param("registrationId", ID) registrationId: string,
  ): Promise<StreamableFile> {
    const photo = await this.guestListService.readPhoto({ organizationId, staff }, registrationId);
    return new StreamableFile(photo, { type: "image/webp" });
  }

  @Delete(":registrationId/photo")
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission("events.manage")
  removePhoto(
    @CurrentActor() actor: Actor,
    @Param("registrationId", ID) registrationId: string,
  ): Promise<void> {
    return this.guestPhotoService.removeByStaff(actor, registrationId);
  }
}

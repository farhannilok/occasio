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
  type StaffMember,
  type StaffMemberDetails,
  type StaffMemberStatus,
  type StaffProfile,
  staffMemberDetailsSchema,
  staffMemberStatusSchema,
  type TemporaryPassword,
} from "@occasio/contracts";
import { z } from "zod";
import { ZodPipe } from "@/http/zod-pipe.js";
import { RateLimit } from "@/login/rate-limit.js";
import { OrganizationGuard, OrganizationId } from "@/organization/organization.guard.js";
import { CurrentStaff, RequirePermission, StaffGuard } from "./staff.guard.js";
import { StaffMembersService } from "./staff-members.service.js";

const ID = new ZodPipe(z.uuid());
const DETAILS = new ZodPipe(staffMemberDetailsSchema);

@Controller("staff/members")
@UseGuards(OrganizationGuard, StaffGuard)
export class StaffMembersController {
  constructor(
    @Inject(StaffMembersService) private readonly staffMembersService: StaffMembersService,
    @Inject(RateLimit) private readonly rateLimit: RateLimit,
  ) {}

  @Get()
  @RequirePermission("staff.manage")
  list(
    @OrganizationId() organizationId: string,
    @CurrentStaff() staff: StaffProfile,
  ): Promise<StaffMember[]> {
    return this.staffMembersService.list({ organizationId, staff });
  }

  @Get(":memberId")
  @RequirePermission("staff.manage")
  read(
    @OrganizationId() organizationId: string,
    @CurrentStaff() staff: StaffProfile,
    @Param("memberId", ID) memberId: string,
  ): Promise<StaffMember> {
    return this.staffMembersService.read({ organizationId, staff }, memberId);
  }

  @Post()
  @RequirePermission("staff.manage")
  async create(
    @OrganizationId() organizationId: string,
    @CurrentStaff() staff: StaffProfile,
    @Body(DETAILS) details: StaffMemberDetails,
  ): Promise<TemporaryPassword> {
    await this.limitNewPasswords(staff);
    return this.staffMembersService.create({ organizationId, staff }, details);
  }

  @Put(":memberId")
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission("staff.manage")
  update(
    @OrganizationId() organizationId: string,
    @CurrentStaff() staff: StaffProfile,
    @Param("memberId", ID) memberId: string,
    @Body(DETAILS) details: StaffMemberDetails,
  ): Promise<void> {
    return this.staffMembersService.update({ organizationId, staff }, memberId, details);
  }

  @Put(":memberId/status")
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission("staff.manage")
  setStatus(
    @OrganizationId() organizationId: string,
    @CurrentStaff() staff: StaffProfile,
    @Param("memberId", ID) memberId: string,
    @Body(new ZodPipe(staffMemberStatusSchema)) { isActive }: StaffMemberStatus,
  ): Promise<void> {
    return this.staffMembersService.setActive({ organizationId, staff }, memberId, isActive);
  }

  @Post(":memberId/password")
  @RequirePermission("staff.manage")
  async resetPassword(
    @OrganizationId() organizationId: string,
    @CurrentStaff() staff: StaffProfile,
    @Param("memberId", ID) memberId: string,
  ): Promise<TemporaryPassword> {
    await this.limitNewPasswords(staff);
    return this.staffMembersService.resetPassword({ organizationId, staff }, memberId);
  }

  @Post(":memberId/unlock")
  @HttpCode(HttpStatus.NO_CONTENT)
  @RequirePermission("staff.manage")
  unlockLogin(
    @OrganizationId() organizationId: string,
    @CurrentStaff() staff: StaffProfile,
    @Param("memberId", ID) memberId: string,
  ): Promise<void> {
    return this.staffMembersService.unlockLogin({ organizationId, staff }, memberId);
  }

  /** Each new password is slow work for the server on purpose. */
  private limitNewPasswords(staff: StaffProfile): Promise<void> {
    return this.rateLimit.use({
      name: "staff-new-password",
      subject: staff.id,
      max: 30,
      windowSeconds: 600,
    });
  }
}

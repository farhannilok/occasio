import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Ip,
  Post,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import { type PasswordLogin, passwordLoginSchema, type StaffProfile } from "@occasio/contracts";
import type { Request, Response } from "express";
import { ZodPipe } from "@/http/zod-pipe.js";
import { LoginLock } from "@/login/login-lock.js";
import { OrganizationGuard, OrganizationId } from "@/organization/organization.guard.js";
import { CurrentStaff, StaffGuard } from "./staff.guard.js";
import { StaffService } from "./staff.service.js";
import { StaffSessions } from "./staff-sessions.js";

@Controller("staff")
@UseGuards(OrganizationGuard)
export class StaffController {
  constructor(
    @Inject(LoginLock) private readonly loginLock: LoginLock,
    @Inject(StaffService) private readonly staffService: StaffService,
    @Inject(StaffSessions) private readonly sessions: StaffSessions,
  ) {}

  @Post("login")
  @HttpCode(HttpStatus.OK)
  async logIn(
    @OrganizationId() organizationId: string,
    @Ip() ip: string,
    @Body(new ZodPipe(passwordLoginSchema)) login: PasswordLogin,
    // "passthrough" lets us set a cookie and still return the profile normally.
    @Res({ passthrough: true }) response: Response,
  ): Promise<StaffProfile> {
    const staff = await this.loginLock.attempt(
      { organizationId, identifier: login.identifier, ip },
      "CREDENTIALS_INCORRECT",
      () => this.staffService.findByLogin(organizationId, login),
    );
    await this.sessions.start(response, { staffId: staff.id, organizationId });
    return staff;
  }

  @Post("logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  async logOut(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.sessions.end(request, response);
  }

  @Get("me")
  @UseGuards(StaffGuard)
  readSelf(@CurrentStaff() staff: StaffProfile): StaffProfile {
    return staff;
  }
}

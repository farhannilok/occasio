import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Ip,
  Post,
  Put,
  Req,
  Res,
  UseGuards,
} from "@nestjs/common";
import {
  type ChangePassword,
  changePasswordSchema,
  type PasswordLogin,
  passwordLoginSchema,
  type StaffProfile,
} from "@occasio/contracts";
import type { Request, Response } from "express";
import { ZodPipe } from "@/http/zod-pipe.js";
import { LoginLock } from "@/login/login-lock.js";
import { Sessions } from "@/login/sessions.js";
import { WorksWithTemporaryPassword } from "@/login/temporary-password.js";
import { OrganizationGuard, OrganizationId } from "@/organization/organization.guard.js";
import { CurrentStaff, StaffGuard } from "./staff.guard.js";
import { type StaffLogin, StaffService } from "./staff.service.js";

@Controller("staff")
@UseGuards(OrganizationGuard)
export class StaffController {
  constructor(
    @Inject(LoginLock) private readonly loginLock: LoginLock,
    @Inject(StaffService) private readonly staffService: StaffService,
    @Inject(Sessions) private readonly sessions: Sessions,
  ) {}

  @Post("login")
  @HttpCode(HttpStatus.OK)
  async logIn(
    @OrganizationId() organizationId: string,
    @Ip() ip: string,
    @Body(new ZodPipe(passwordLoginSchema)) input: PasswordLogin,
    // "passthrough" lets us set a cookie and still return the profile normally.
    @Res({ passthrough: true }) response: Response,
  ): Promise<StaffProfile> {
    const login = await this.loginLock.attempt(
      { organizationId, identifier: input.identifier, ip },
      "CREDENTIALS_INCORRECT",
      () => this.staffService.findByLogin(organizationId, input),
    );
    return this.startSession(response, organizationId, login);
  }

  @Post("logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  async logOut(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.sessions.end("staff", request, response);
  }

  @Get("me")
  @UseGuards(StaffGuard)
  @WorksWithTemporaryPassword()
  readSelf(@CurrentStaff() staff: StaffProfile): StaffProfile {
    return staff;
  }

  /** Asks for the current password, so an unattended computer is not enough. */
  @Put("me/password")
  @UseGuards(StaffGuard)
  @WorksWithTemporaryPassword()
  async changePassword(
    @OrganizationId() organizationId: string,
    @CurrentStaff() staff: StaffProfile,
    @Ip() ip: string,
    @Body(new ZodPipe(changePasswordSchema)) input: ChangePassword,
    @Res({ passthrough: true }) response: Response,
  ): Promise<StaffProfile> {
    const login = await this.loginLock.attempt(
      { organizationId, identifier: staff.phone, ip },
      "PASSWORD_INCORRECT",
      () => this.staffService.changePassword(organizationId, staff.id, input),
    );
    return this.startSession(response, organizationId, login);
  }

  private async startSession(
    response: Response,
    organizationId: string,
    { staff, loginVersion }: StaffLogin,
  ): Promise<StaffProfile> {
    await this.sessions.start("staff", response, {
      personId: staff.id,
      organizationId,
      loginVersion,
    });
    return staff;
  }
}

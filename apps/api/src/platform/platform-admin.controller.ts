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
  type PlatformAdmin,
  type PlatformLogin,
  platformLoginSchema,
} from "@occasio/contracts";
import type { Request, Response } from "express";
import { ZodPipe } from "@/http/zod-pipe.js";
import { LoginLock } from "@/login/login-lock.js";
import { Sessions } from "@/login/sessions.js";
import { WorksWithTemporaryPassword } from "@/login/temporary-password.js";
import { PlatformAddressGuard } from "./platform-address.guard.js";
import { CurrentAdmin, PlatformAdminGuard } from "./platform-admin.guard.js";
import { type AdminLogin, PlatformAdminService } from "./platform-admin.service.js";

/** Stands where the login lock expects an organization. No organization has such an id. */
const PLATFORM = "platform";

@Controller("platform")
@UseGuards(PlatformAddressGuard)
export class PlatformAdminController {
  constructor(
    @Inject(LoginLock) private readonly loginLock: LoginLock,
    @Inject(PlatformAdminService) private readonly adminService: PlatformAdminService,
    @Inject(Sessions) private readonly sessions: Sessions,
  ) {}

  @Post("login")
  @HttpCode(HttpStatus.OK)
  async logIn(
    @Ip() ip: string,
    @Body(new ZodPipe(platformLoginSchema)) input: PlatformLogin,
    @Res({ passthrough: true }) response: Response,
  ): Promise<PlatformAdmin> {
    const login = await this.loginLock.attempt(
      { organizationId: PLATFORM, identifier: input.email, ip },
      "CREDENTIALS_INCORRECT",
      () => this.adminService.findByLogin(input),
    );
    return this.startSession(response, login);
  }

  @Post("logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  async logOut(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.sessions.end("platform", request, response);
  }

  @Get("me")
  @UseGuards(PlatformAdminGuard)
  @WorksWithTemporaryPassword()
  readSelf(@CurrentAdmin() admin: PlatformAdmin): PlatformAdmin {
    return admin;
  }

  @Put("me/password")
  @UseGuards(PlatformAdminGuard)
  @WorksWithTemporaryPassword()
  async changePassword(
    @CurrentAdmin() admin: PlatformAdmin,
    @Ip() ip: string,
    @Body(new ZodPipe(changePasswordSchema)) input: ChangePassword,
    @Res({ passthrough: true }) response: Response,
  ): Promise<PlatformAdmin> {
    const login = await this.loginLock.attempt(
      { organizationId: PLATFORM, identifier: admin.email, ip },
      "PASSWORD_INCORRECT",
      () => this.adminService.changePassword(admin.id, input),
    );
    return this.startSession(response, login);
  }

  private async startSession(
    response: Response,
    { admin, loginVersion }: AdminLogin,
  ): Promise<PlatformAdmin> {
    await this.sessions.start("platform", response, {
      personId: admin.id,
      organizationId: null,
      loginVersion,
    });
    return admin;
  }
}

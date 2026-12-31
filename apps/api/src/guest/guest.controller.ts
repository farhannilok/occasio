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
import {
  type GuestProfile,
  type LoginCodeChallenge,
  type RequestLoginCode,
  requestLoginCodeSchema,
  type VerifyLoginCode,
  verifyLoginCodeSchema,
} from "@occasio/contracts";
import type { Request, Response } from "express";
import { ApiException } from "@/errors/api-exception.js";
import { ZodPipe } from "@/http/zod-pipe.js";
import { LoginCodes } from "@/login/login-codes.js";
import { Sessions } from "@/login/sessions.js";
import { OrganizationGuard, OrganizationId } from "@/organization/organization.guard.js";
import { CurrentGuest, GuestGuard } from "./guest.guard.js";
import { GuestService } from "./guest.service.js";

@Controller("guest")
@UseGuards(OrganizationGuard)
export class GuestController {
  constructor(
    @Inject(LoginCodes) private readonly loginCodes: LoginCodes,
    @Inject(GuestService) private readonly guestService: GuestService,
    @Inject(Sessions) private readonly sessions: Sessions,
  ) {}

  @Post("login-code")
  @HttpCode(HttpStatus.OK)
  async sendLoginCode(
    @OrganizationId() organizationId: string,
    @Ip() ip: string,
    @Body(new ZodPipe(requestLoginCodeSchema)) { identifier }: RequestLoginCode,
  ): Promise<LoginCodeChallenge> {
    const canReceive =
      !isEmail(identifier) ||
      (await this.guestService.findByEmail(organizationId, identifier)) !== null;
    return this.loginCodes.send({ organizationId, identifier, ip }, canReceive);
  }

  @Post("login")
  @HttpCode(HttpStatus.OK)
  async logIn(
    @OrganizationId() organizationId: string,
    @Ip() ip: string,
    @Body(new ZodPipe(verifyLoginCodeSchema)) login: VerifyLoginCode,
    @Res({ passthrough: true }) response: Response,
  ): Promise<GuestProfile> {
    const identifier = await this.loginCodes.verify(login, { organizationId, ip });
    const guest = isEmail(identifier)
      ? await this.guestService.findByEmail(organizationId, identifier)
      : await this.guestService.findOrCreateByPhone(organizationId, identifier);
    if (!guest) throw new ApiException("CODE_INCORRECT");

    await this.sessions.start("guest", response, { personId: guest.id, organizationId });
    return guest;
  }

  @Post("logout")
  @HttpCode(HttpStatus.NO_CONTENT)
  async logOut(@Req() request: Request, @Res({ passthrough: true }) response: Response) {
    await this.sessions.end("guest", request, response);
  }

  @Get("me")
  @UseGuards(GuestGuard)
  readSelf(@CurrentGuest() guest: GuestProfile): GuestProfile {
    return guest;
  }
}

/** The contract allows only a standard phone number or an email, so this is enough. */
function isEmail(identifier: string): boolean {
  return identifier.includes("@");
}

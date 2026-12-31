import {
  Body,
  Controller,
  Delete,
  Get,
  Header,
  HttpCode,
  HttpStatus,
  Inject,
  Ip,
  Post,
  Put,
  Req,
  Res,
  StreamableFile,
  UseGuards,
} from "@nestjs/common";
import {
  type GuestDetails,
  type GuestProfile,
  guestDetailsSchema,
  type LoginCodeChallenge,
  type RequestLoginCode,
  requestLoginCodeSchema,
  type VerifyLoginCode,
  verifyLoginCodeSchema,
} from "@occasio/contracts";
import type { Request, Response } from "express";
import { ApiException } from "@/errors/api-exception.js";
import { ZodPipe } from "@/http/zod-pipe.js";
import { readImageBody } from "@/image/read-image-body.js";
import { LoginCodes } from "@/login/login-codes.js";
import { RateLimit } from "@/login/rate-limit.js";
import { Sessions } from "@/login/sessions.js";
import { OrganizationGuard, OrganizationId } from "@/organization/organization.guard.js";
import type { GuestActor } from "@/registration/registration.service.js";
import { CurrentGuest, CurrentGuestActor, GuestGuard } from "./guest.guard.js";
import { GuestService } from "./guest.service.js";
import { GuestPhotoService } from "./guest-photo.service.js";

const ONE_HOUR_SECONDS = 60 * 60;

@Controller("guest")
@UseGuards(OrganizationGuard)
export class GuestController {
  constructor(
    @Inject(LoginCodes) private readonly loginCodes: LoginCodes,
    @Inject(GuestService) private readonly guestService: GuestService,
    @Inject(Sessions) private readonly sessions: Sessions,
    @Inject(GuestPhotoService) private readonly guestPhotoService: GuestPhotoService,
    @Inject(RateLimit) private readonly rateLimit: RateLimit,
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

  @Put("me")
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(GuestGuard)
  updateSelf(
    @CurrentGuestActor() actor: GuestActor,
    @Body(new ZodPipe(guestDetailsSchema)) details: GuestDetails,
  ): Promise<void> {
    return this.guestService.updateDetails(actor, details);
  }

  /** There is deliberately no way to name another guest here. */
  @Get("me/photo")
  @UseGuards(GuestGuard)
  // Nothing between us and the guest may keep a copy, and neither may a shared computer.
  @Header("Cache-Control", "private, no-store")
  async readPhoto(
    @OrganizationId() organizationId: string,
    @CurrentGuest() guest: GuestProfile,
  ): Promise<StreamableFile> {
    return new StreamableFile(await this.guestPhotoService.read(organizationId, guest), {
      type: "image/webp",
    });
  }

  /** The request body is the picture itself. */
  @Put("me/photo")
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(GuestGuard)
  async setPhoto(@CurrentGuestActor() actor: GuestActor, @Req() request: Request): Promise<void> {
    // Preparing a picture is heavy work for the server.
    await this.rateLimit.use({
      name: "guest-photo",
      subject: actor.guestId,
      max: 20,
      windowSeconds: ONE_HOUR_SECONDS,
    });
    await this.guestPhotoService.set(actor, await readImageBody(request));
  }

  @Delete("me/photo")
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(GuestGuard)
  removePhoto(@CurrentGuestActor() actor: GuestActor): Promise<void> {
    return this.guestPhotoService.remove(actor);
  }
}

/** The contract allows only a standard phone number or an email, so this is enough. */
function isEmail(identifier: string): boolean {
  return identifier.includes("@");
}

import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Inject,
  Injectable,
} from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import type { PlatformAdmin } from "@occasio/contracts";
import type { Request } from "express";
import { ApiException } from "@/errors/api-exception.js";
import { Sessions } from "@/login/sessions.js";
import { requireEarlyRoute } from "@/login/temporary-password.js";
import { PlatformAdminService } from "./platform-admin.service.js";

type PlatformRequest = Request & { admin: PlatformAdmin };

/** Use after PlatformAddressGuard: @UseGuards(PlatformAddressGuard, PlatformAdminGuard). */
@Injectable()
export class PlatformAdminGuard implements CanActivate {
  constructor(
    @Inject(Sessions) private readonly sessions: Sessions,
    @Inject(PlatformAdminService) private readonly adminService: PlatformAdminService,
    @Inject(Reflector) private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<PlatformRequest>();
    const session = await this.sessions.read("platform", request);
    const admin =
      session && (await this.adminService.findBySession(session.personId, session.loginVersion));
    if (!admin) throw new ApiException("UNAUTHENTICATED");
    if (admin.mustChangePassword) requireEarlyRoute(this.reflector, context);
    request.admin = admin;
    return true;
  }
}

/** Gives a controller the person found by PlatformAdminGuard. */
export const CurrentAdmin = createParamDecorator(
  (_data: unknown, context: ExecutionContext): PlatformAdmin =>
    context.switchToHttp().getRequest<PlatformRequest>().admin,
);

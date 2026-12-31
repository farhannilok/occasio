import { type CanActivate, type ExecutionContext, Inject, Injectable } from "@nestjs/common";
import type { Request } from "express";
import { ENV, type Env } from "@/config/env.js";
import { ApiException } from "@/errors/api-exception.js";

/**
 * Opens the master admin only at admin.<our domain>. Everywhere else, such as at the
 * address of an organization, it does not seem to exist.
 */
@Injectable()
export class PlatformAddressGuard implements CanActivate {
  constructor(@Inject(ENV) private readonly env: Env) {}

  canActivate(context: ExecutionContext): boolean {
    const { hostname = "" } = context.switchToHttp().getRequest<Request>();
    if (hostname.toLowerCase() === `admin.${this.env.ROOT_DOMAIN}`) return true;
    throw new ApiException("NOT_FOUND");
  }
}

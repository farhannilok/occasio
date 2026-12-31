import { type CanActivate, type ExecutionContext, Injectable } from "@nestjs/common";
import type { Request } from "express";
import { ApiException } from "@/errors/api-exception.js";

const READ_ONLY_METHODS = ["GET", "HEAD", "OPTIONS"];

/**
 * Stops another website from quietly acting as someone who is logged in here. Browsers
 * always say which site a change came from, and a page cannot fake it.
 *
 * Cookie rules alone are not enough: to a browser, rival.occasio.io and adsn.occasio.io
 * are parts of the same site.
 */
@Injectable()
export class SameOriginGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    if (READ_ONLY_METHODS.includes(request.method)) return true;

    const origin = request.get("origin") ?? "";
    if (URL.canParse(origin) && new URL(origin).hostname === request.hostname) return true;
    throw new ApiException("FORBIDDEN");
  }
}

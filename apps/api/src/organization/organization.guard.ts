import {
  type CanActivate,
  createParamDecorator,
  type ExecutionContext,
  Inject,
  Injectable,
} from "@nestjs/common";
import { slugSchema } from "@occasio/contracts";
import type { Request } from "express";
import { ENV, type Env } from "@/config/env.js";
import { Database } from "@/database/database.js";
import { ApiException } from "@/errors/api-exception.js";

export type OrganizationRequest = Request & { organizationId: string };

/**
 * Works out the organization from the web address, never from anything the visitor
 * sends in the request itself. Unknown and suspended addresses get the same answer,
 * so nobody can find out who our customers are by guessing.
 */
@Injectable()
export class OrganizationGuard implements CanActivate {
  constructor(
    @Inject(ENV) private readonly env: Env,
    @Inject(Database) private readonly database: Database,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<OrganizationRequest>();
    const slug = this.readSlug(request.hostname);
    const organizationId = slug && (await this.database.findActiveOrganizationId(slug));
    if (!organizationId) throw new ApiException("ORGANIZATION_UNAVAILABLE");

    request.organizationId = organizationId;
    return true;
  }

  private readSlug(hostname = ""): string | null {
    const suffix = `.${this.env.ROOT_DOMAIN}`;
    const address = hostname.toLowerCase();
    if (!address.endsWith(suffix)) return null;
    return slugSchema.safeParse(address.slice(0, -suffix.length)).data ?? null;
  }
}

/** Gives a controller the id found by OrganizationGuard. */
export const OrganizationId = createParamDecorator(
  (_data: unknown, context: ExecutionContext): string =>
    context.switchToHttp().getRequest<OrganizationRequest>().organizationId,
);

import { Controller, Get, Inject, UseGuards } from "@nestjs/common";
import type { Organization } from "@occasio/contracts";
import { OrganizationGuard, OrganizationId } from "./organization.guard.js";
import { OrganizationService } from "./organization.service.js";

@Controller("organization")
@UseGuards(OrganizationGuard)
export class OrganizationController {
  constructor(
    @Inject(OrganizationService) private readonly organizationService: OrganizationService,
  ) {}

  /** The organization whose address the visitor is on. */
  @Get()
  read(@OrganizationId() organizationId: string): Promise<Organization> {
    return this.organizationService.read(organizationId);
  }
}

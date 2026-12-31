import { Controller, Get, Inject, UseGuards } from "@nestjs/common";
import type { Organization } from "@occasio/contracts";
import { Database } from "@/database/database.js";
import { organizations } from "@/database/schema.js";
import { ApiException } from "@/errors/api-exception.js";
import { OrganizationGuard, OrganizationId } from "./organization.guard.js";

@Controller("organization")
@UseGuards(OrganizationGuard)
export class OrganizationController {
  constructor(@Inject(Database) private readonly database: Database) {}

  /** The organization whose address the visitor is on. */
  @Get()
  async read(@OrganizationId() organizationId: string): Promise<Organization> {
    const [organization] = await this.database.forOrganization(organizationId, (transaction) =>
      transaction
        .select({
          slug: organizations.slug,
          nameBn: organizations.nameBn,
          nameEn: organizations.nameEn,
          contactPhone: organizations.contactPhone,
          contactEmail: organizations.contactEmail,
        })
        .from(organizations),
    );
    if (!organization) throw new ApiException("ORGANIZATION_UNAVAILABLE");
    return organization;
  }
}

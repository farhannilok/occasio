import { Inject, Injectable } from "@nestjs/common";
import {
  type CreatedOrganization,
  type CreateOrganization,
  DEFAULT_PERMISSIONS,
  type ListedOrganization,
} from "@occasio/contracts";
import { and, desc, eq, getTableColumns } from "drizzle-orm";
import { Database } from "@/database/database.js";
import { isUniqueViolation } from "@/database/database-errors.js";
import { events, organizations, registrations, staffMembers } from "@/database/schema.js";
import { ApiException } from "@/errors/api-exception.js";
import { hashPassword } from "@/login/password-hash.js";
import { createReadableCode } from "@/login/readable-code.js";
import { recordPlatformActivity } from "./platform-activity-log.js";

/** The organizations from the outside. The database gives no access to their guests here. */
@Injectable()
export class PlatformOrganizationService {
  constructor(@Inject(Database) private readonly database: Database) {}

  /** The newest first. */
  async list(): Promise<ListedOrganization[]> {
    const rows = await this.database.forPlatform((transaction) => {
      const { id, slug, nameBn, nameEn, status, createdAt } = getTableColumns(organizations);
      return transaction
        .select({
          id,
          slug,
          nameBn,
          nameEn,
          status,
          createdAt,
          ownerName: staffMembers.name,
          eventCount: transaction.$count(events, eq(events.organizationId, organizations.id)),
          registrationCount: transaction.$count(
            registrations,
            and(
              eq(registrations.organizationId, organizations.id),
              eq(registrations.status, "confirmed"),
            ),
          ),
        })
        .from(organizations)
        .leftJoin(
          staffMembers,
          and(eq(staffMembers.organizationId, organizations.id), eq(staffMembers.role, "owner")),
        )
        .orderBy(desc(organizations.createdAt), organizations.slug);
    });
    return rows.map((row) => ({ ...row, createdAt: row.createdAt.toISOString() }));
  }

  /** Opens the organization's site at once, with an owner who can log in. */
  async create(
    adminId: string,
    { owner, ...organization }: CreateOrganization,
  ): Promise<CreatedOrganization> {
    const temporaryPassword = createReadableCode();
    const passwordHash = await hashPassword(temporaryPassword);
    try {
      return await this.database.forPlatform(async (transaction) => {
        const [created] = await transaction
          .insert(organizations)
          .values(organization)
          .returning({ id: organizations.id });
        if (!created) throw new Error("The organization was not saved");
        const organizationId = created.id;
        await transaction.insert(staffMembers).values({
          ...owner,
          organizationId,
          role: "owner",
          permissions: DEFAULT_PERMISSIONS.owner,
          passwordHash,
          mustChangePassword: true,
        });
        await recordPlatformActivity(transaction, {
          adminId,
          action: "organization.created",
          organizationId,
          details: { slug: organization.slug },
        });
        return { organizationId, temporaryPassword };
      });
    } catch (error) {
      if (isUniqueViolation(error, "organizations_slug_unique"))
        throw new ApiException("SLUG_TAKEN");
      throw error;
    }
  }
}

import { Inject, Injectable } from "@nestjs/common";
import {
  type ChangeOrganizationStatus,
  type CreatedOrganization,
  type CreateOrganization,
  DEFAULT_PERMISSIONS,
  type ListedOrganization,
  type ManagedOrganization,
  type OwnerDetails,
  ownerDetailsSchema,
  type TemporaryPassword,
} from "@occasio/contracts";
import { and, desc, eq, sql } from "drizzle-orm";
import { Database, type Transaction } from "@/database/database.js";
import { isUniqueViolation } from "@/database/database-errors.js";
import { events, organizations, registrations, staffMembers } from "@/database/schema.js";
import { ApiException } from "@/errors/api-exception.js";
import { LoginLock } from "@/login/login-lock.js";
import { hashPassword } from "@/login/password-hash.js";
import { createReadableCode } from "@/login/readable-code.js";
import { recordPlatformActivity } from "./platform-activity-log.js";

/** The organizations from the outside. The database gives no access to their guests here. */
@Injectable()
export class PlatformOrganizationService {
  constructor(
    @Inject(Database) private readonly database: Database,
    @Inject(LoginLock) private readonly loginLock: LoginLock,
  ) {}

  /** The newest first. */
  async list(): Promise<ListedOrganization[]> {
    const rows = await this.database.forPlatform((transaction) =>
      transaction
        .select({ ...describeOrganization(transaction), ownerName: staffMembers.name })
        .from(organizations)
        .leftJoin(staffMembers, isOwnerOf(organizations.id))
        .orderBy(desc(organizations.createdAt), organizations.slug),
    );
    return rows.map(withReadableDate);
  }

  async read(organizationId: string): Promise<ManagedOrganization> {
    const [row] = await this.database.forPlatform((transaction) => {
      const { contactPhone, contactEmail } = organizations;
      const { name, phone, email, mustChangePassword } = staffMembers;
      return transaction
        .select({
          ...describeOrganization(transaction),
          contactPhone,
          contactEmail,
          owner: { name, phone, email, mustChangePassword },
        })
        .from(organizations)
        .innerJoin(staffMembers, isOwnerOf(organizations.id))
        .where(eq(organizations.id, organizationId));
    });
    if (!row) throw new ApiException("NOT_FOUND");

    const locks = await Promise.all(
      [row.owner.phone, row.owner.email].map((identifier) =>
        this.loginLock.isLocked({ organizationId, identifier }),
      ),
    );
    return {
      ...withReadableDate(row),
      owner: { ...row.owner, isLoginLocked: locks.includes(true) },
    };
  }

  /**
   * A suspended site closes at once for guests and staff alike, because every request looks
   * the organization up again. Nothing is deleted.
   */
  async setStatus(
    adminId: string,
    organizationId: string,
    { status }: ChangeOrganizationStatus,
  ): Promise<void> {
    await this.database.forPlatform(async (transaction) => {
      const [before] = await transaction
        .select({ status: organizations.status })
        .from(organizations)
        .where(eq(organizations.id, organizationId))
        .for("update");
      if (!before) throw new ApiException("NOT_FOUND");
      // Pressed twice, or a colleague was faster.
      if (before.status === status) return;
      await transaction
        .update(organizations)
        .set({ status })
        .where(eq(organizations.id, organizationId));
      const action = status === "suspended" ? "organization.suspended" : "organization.reactivated";
      await recordPlatformActivity(transaction, { adminId, action, organizationId });
    });
  }

  /** For a new phone number, or when another person takes over. */
  async updateOwner(adminId: string, organizationId: string, owner: OwnerDetails): Promise<void> {
    try {
      await this.database.forPlatform(async (transaction) => {
        const before = await findOwner(transaction, organizationId);
        await transaction.update(staffMembers).set(owner).where(isOwnerOf(organizationId));
        // Says which details changed, but does not copy anyone's phone number into the log.
        const fields = ownerDetailsSchema.keyof().options;
        await recordPlatformActivity(transaction, {
          adminId,
          action: "owner.updated",
          organizationId,
          details: { changed: fields.filter((field) => before[field] !== owner[field]) },
        });
      });
    } catch (error) {
      if (isUniqueViolation(error, PHONE_IS_UNIQUE)) throw new ApiException("PHONE_TAKEN");
      if (isUniqueViolation(error, EMAIL_IS_UNIQUE)) throw new ApiException("EMAIL_TAKEN");
      throw error;
    }
  }

  /** Ends every open login of the owner, and lets them try again at once if they were locked. */
  async resetOwnerPassword(adminId: string, organizationId: string): Promise<TemporaryPassword> {
    const temporaryPassword = createReadableCode();
    const passwordHash = await hashPassword(temporaryPassword);
    const owner = await this.database.forPlatform(async (transaction) => {
      const found = await findOwner(transaction, organizationId);
      await transaction
        .update(staffMembers)
        .set({
          passwordHash,
          mustChangePassword: true,
          loginVersion: sql`${staffMembers.loginVersion} + 1`,
        })
        .where(isOwnerOf(organizationId));
      await recordPlatformActivity(transaction, {
        adminId,
        action: "owner.password_reset",
        organizationId,
      });
      return found;
    });
    await this.loginLock.unlock({ organizationId, identifier: owner.phone });
    await this.loginLock.unlock({ organizationId, identifier: owner.email });
    return { memberId: owner.id, temporaryPassword };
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
      if (isUniqueViolation(error, SLUG_IS_UNIQUE)) throw new ApiException("SLUG_TAKEN");
      throw error;
    }
  }
}

/** The names that the database gave to these rules. */
const SLUG_IS_UNIQUE = "organizations_slug_unique";
const PHONE_IS_UNIQUE = "staff_members_organization_id_phone_unique";
const EMAIL_IS_UNIQUE = "staff_members_organization_id_email_unique";

const isOwnerOf = (organizationId: string | typeof organizations.id) =>
  and(eq(staffMembers.organizationId, organizationId), eq(staffMembers.role, "owner"));

/** What the list and the page of one organization have in common. */
function describeOrganization(transaction: Transaction) {
  const { id, slug, nameBn, nameEn, status, createdAt } = organizations;
  const isConfirmed = and(
    eq(registrations.organizationId, organizations.id),
    eq(registrations.status, "confirmed"),
  );
  const isRecent = sql`${registrations.confirmedAt} > now() - interval '30 days'`;
  return {
    id,
    slug,
    nameBn,
    nameEn,
    status,
    createdAt,
    eventCount: transaction.$count(events, eq(events.organizationId, organizations.id)),
    registrationCount: transaction.$count(registrations, isConfirmed),
    recentRegistrationCount: transaction.$count(registrations, and(isConfirmed, isRecent)),
  };
}

function withReadableDate<Row extends { createdAt: Date }>(row: Row) {
  return { ...row, createdAt: row.createdAt.toISOString() };
}

/** Locks the account, so nothing changes in between. */
async function findOwner(transaction: Transaction, organizationId: string) {
  const { id, name, phone, email } = staffMembers;
  const [owner] = await transaction
    .select({ id, name, phone, email })
    .from(staffMembers)
    .where(isOwnerOf(organizationId))
    .for("update");
  if (!owner) throw new ApiException("NOT_FOUND");
  return owner;
}

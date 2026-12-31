import { Inject, Injectable } from "@nestjs/common";
import type {
  Permission,
  StaffMember,
  StaffMemberDetails,
  StaffProfile,
  TemporaryPassword,
} from "@occasio/contracts";
import { asc, eq, sql } from "drizzle-orm";
import type { PgUpdateSetSource } from "drizzle-orm/pg-core";
import { recordActivity } from "@/activity/activity-log.js";
import { Database, type Transaction } from "@/database/database.js";
import { isUniqueViolation } from "@/database/database-errors.js";
import { staffMembers } from "@/database/schema.js";
import { ApiException } from "@/errors/api-exception.js";
import { LoginLock } from "@/login/login-lock.js";
import { hashPassword } from "@/login/password-hash.js";
import { createReadableCode } from "@/login/readable-code.js";
import { toProfile } from "./staff.service.js";

type StaffRow = typeof staffMembers.$inferSelect;

/** The staff member who makes the change. */
interface Manager {
  organizationId: string;
  staff: StaffProfile;
}

/**
 * The accounts of an organization's staff. Two rules keep anyone from gaining power:
 * nobody gives a permission they do not have themselves, and nobody touches the account of
 * someone who may do more, because a new password would let them in as that person.
 */
@Injectable()
export class StaffMembersService {
  constructor(
    @Inject(Database) private readonly database: Database,
    @Inject(LoginLock) private readonly loginLock: LoginLock,
  ) {}

  async list(manager: Manager): Promise<StaffMember[]> {
    const rows = await this.database.forOrganization(manager.organizationId, (transaction) =>
      transaction.select().from(staffMembers).orderBy(asc(staffMembers.name), asc(staffMembers.id)),
    );
    return Promise.all(rows.map((row) => this.toMember(manager, row)));
  }

  async read(manager: Manager, memberId: string): Promise<StaffMember> {
    const row = await this.database.forOrganization(manager.organizationId, (transaction) =>
      findRow(transaction, memberId),
    );
    return this.toMember(manager, row);
  }

  async create(manager: Manager, details: StaffMemberDetails): Promise<TemporaryPassword> {
    requireOwnPermissions(manager.staff, details.permissions);
    const temporaryPassword = createReadableCode();
    const passwordHash = await hashPassword(temporaryPassword);
    const memberId = await this.save(manager, async (transaction) => {
      const [created] = await transaction
        .insert(staffMembers)
        .values({
          ...details,
          organizationId: manager.organizationId,
          passwordHash,
          mustChangePassword: true,
        })
        .returning();
      if (!created) throw new Error("The staff member was not saved");
      const { role, permissions } = details;
      await recordActivity(transaction, toActor(manager), "staff.created", created.id, {
        role,
        permissions,
      });
      return created.id;
    });
    return { memberId, temporaryPassword };
  }

  async update(manager: Manager, memberId: string, details: StaffMemberDetails): Promise<void> {
    requireOwnPermissions(manager.staff, details.permissions);
    await this.save(manager, async (transaction) => {
      const before = await changeMember(transaction, manager, memberId, details);
      await recordActivity(transaction, toActor(manager), "staff.updated", memberId, {
        before: { role: before.role, permissions: before.permissions },
        after: { role: details.role, permissions: details.permissions },
      });
    });
  }

  /** Switching off ends every open login. Nothing is deleted, so the records stay complete. */
  async setActive(manager: Manager, memberId: string, isActive: boolean): Promise<void> {
    await this.save(manager, async (transaction) => {
      const changes = isActive ? { isActive } : { isActive, ...END_LOGINS };
      await changeMember(transaction, manager, memberId, changes);
      const action = isActive ? "staff.switched_on" : "staff.switched_off";
      await recordActivity(transaction, toActor(manager), action, memberId);
    });
  }

  /** For someone who forgot their password, or whose phone was stolen. */
  async resetPassword(manager: Manager, memberId: string): Promise<TemporaryPassword> {
    const temporaryPassword = createReadableCode();
    const passwordHash = await hashPassword(temporaryPassword);
    await this.save(manager, async (transaction) => {
      await changeMember(transaction, manager, memberId, {
        passwordHash,
        mustChangePassword: true,
        ...END_LOGINS,
      });
      await recordActivity(transaction, toActor(manager), "staff.password_reset", memberId);
    });
    return { memberId, temporaryPassword };
  }

  /** Allowed for everyone, the owner included, because it opens nothing by itself. */
  async unlockLogin(manager: Manager, memberId: string): Promise<void> {
    const { organizationId } = manager;
    const { phone, email } = await this.save(manager, async (transaction) => {
      const row = await findRow(transaction, memberId);
      await recordActivity(transaction, toActor(manager), "staff.login_unlocked", memberId);
      return row;
    });
    await this.loginLock.unlock({ organizationId, identifier: phone });
    await this.loginLock.unlock({ organizationId, identifier: email });
  }

  private async save<Result>(
    { organizationId }: Manager,
    work: (transaction: Transaction) => Promise<Result>,
  ): Promise<Result> {
    try {
      return await this.database.forOrganization(organizationId, work);
    } catch (error) {
      if (isUniqueViolation(error, PHONE_IS_UNIQUE)) throw new ApiException("PHONE_TAKEN");
      if (isUniqueViolation(error, EMAIL_IS_UNIQUE)) throw new ApiException("EMAIL_TAKEN");
      throw error;
    }
  }

  private async toMember(manager: Manager, row: StaffRow): Promise<StaffMember> {
    const { organizationId } = manager;
    const locks = await Promise.all(
      [row.phone, row.email].map((identifier) =>
        this.loginLock.isLocked({ organizationId, identifier }),
      ),
    );
    return {
      ...toProfile(row),
      isActive: row.isActive,
      isLoginLocked: locks.includes(true),
      canBeManaged: canManage(manager.staff, row),
    };
  }
}

/** The names that the database gave to these two rules. */
const PHONE_IS_UNIQUE = "staff_members_organization_id_phone_unique";
const EMAIL_IS_UNIQUE = "staff_members_organization_id_email_unique";

const END_LOGINS = { loginVersion: sql`${staffMembers.loginVersion} + 1` };

function toActor({ organizationId, staff }: Manager) {
  return { organizationId, staffId: staff.id };
}

function hasAll(staff: StaffProfile, permissions: Permission[]): boolean {
  return permissions.every((permission) => staff.permissions.includes(permission));
}

function canManage(staff: StaffProfile, row: StaffRow): boolean {
  return row.id !== staff.id && row.role !== "owner" && hasAll(staff, row.permissions);
}

function requireOwnPermissions(staff: StaffProfile, permissions: Permission[]) {
  if (!hasAll(staff, permissions)) throw new ApiException("FORBIDDEN");
}

async function findRow(transaction: Transaction, memberId: string): Promise<StaffRow> {
  const [row] = await transaction.select().from(staffMembers).where(eq(staffMembers.id, memberId));
  if (!row) throw new ApiException("NOT_FOUND");
  return row;
}

/** Returns how the account was before. It is locked first, so nothing changes in between. */
async function changeMember(
  transaction: Transaction,
  manager: Manager,
  memberId: string,
  changes: PgUpdateSetSource<typeof staffMembers>,
): Promise<StaffRow> {
  const [row] = await transaction
    .select()
    .from(staffMembers)
    .where(eq(staffMembers.id, memberId))
    .for("update");
  if (!row) throw new ApiException("NOT_FOUND");
  if (!canManage(manager.staff, row)) throw new ApiException("FORBIDDEN");
  await transaction.update(staffMembers).set(changes).where(eq(staffMembers.id, memberId));
  return row;
}

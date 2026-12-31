import { Inject, Injectable } from "@nestjs/common";
import {
  type ChangePassword,
  type PasswordLogin,
  permissionSchema,
  type StaffProfile,
} from "@occasio/contracts";
import { and, eq, or, type SQL, sql } from "drizzle-orm";
import { recordActivity } from "@/activity/activity-log.js";
import { Database } from "@/database/database.js";
import { staffMembers } from "@/database/schema.js";
import { hashPassword, isCorrectPassword } from "@/login/password-hash.js";

/** A person together with what their session needs to know. */
export interface StaffLogin {
  staff: StaffProfile;
  loginVersion: number;
}

@Injectable()
export class StaffService {
  constructor(@Inject(Database) private readonly database: Database) {}

  /** Null when anything is wrong, without saying what. */
  async findByLogin(organizationId: string, login: PasswordLogin): Promise<StaffLogin | null> {
    const staff = await this.findActive(
      organizationId,
      or(eq(staffMembers.phone, login.identifier), eq(staffMembers.email, login.identifier)),
    );
    const isCorrect = await isCorrectPassword(login.password, staff?.passwordHash);
    return staff && isCorrect ? toLogin(staff) : null;
  }

  /** Null once the person was switched off, or their password changed since they logged in. */
  async findBySession(
    organizationId: string,
    staffId: string,
    loginVersion: number,
  ): Promise<StaffProfile | null> {
    const staff = await this.findActive(
      organizationId,
      and(eq(staffMembers.id, staffId), eq(staffMembers.loginVersion, loginVersion)),
    );
    return staff ? toProfile(staff) : null;
  }

  /** Null when the current password is wrong. All open logins end. */
  async changePassword(
    organizationId: string,
    staffId: string,
    { currentPassword, newPassword }: ChangePassword,
  ): Promise<StaffLogin | null> {
    const staff = await this.findActive(organizationId, eq(staffMembers.id, staffId));
    if (!staff || !(await isCorrectPassword(currentPassword, staff.passwordHash))) return null;

    const passwordHash = await hashPassword(newPassword);
    return this.database.forOrganization(organizationId, async (transaction) => {
      const [changed] = await transaction
        .update(staffMembers)
        .set({
          passwordHash,
          mustChangePassword: false,
          loginVersion: sql`${staffMembers.loginVersion} + 1`,
        })
        // A colleague may have reset the password or switched the account off meanwhile.
        .where(
          and(
            eq(staffMembers.id, staffId),
            eq(staffMembers.isActive, true),
            eq(staffMembers.loginVersion, staff.loginVersion),
          ),
        )
        .returning();
      if (!changed) return null;
      await recordActivity(
        transaction,
        { organizationId, staffId },
        "staff.password_changed",
        staffId,
      );
      return toLogin(changed);
    });
  }

  private async findActive(organizationId: string, condition: SQL | undefined) {
    const [staff] = await this.database.forOrganization(organizationId, (transaction) =>
      transaction
        .select()
        .from(staffMembers)
        .where(and(eq(staffMembers.isActive, true), condition)),
    );
    return staff;
  }
}

function toLogin(staff: typeof staffMembers.$inferSelect): StaffLogin {
  return { staff: toProfile(staff), loginVersion: staff.loginVersion };
}

/** Lists each field by name, so a private one can never slip out by being added later. */
export function toProfile(staff: typeof staffMembers.$inferSelect): StaffProfile {
  return {
    id: staff.id,
    name: staff.name,
    phone: staff.phone,
    email: staff.email,
    role: staff.role,
    // The owner always has every permission, so nobody can lock them out.
    permissions: staff.role === "owner" ? permissionSchema.options : staff.permissions,
    mustChangePassword: staff.mustChangePassword,
  };
}

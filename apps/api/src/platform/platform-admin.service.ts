import { Inject, Injectable } from "@nestjs/common";
import type { ChangePassword, PlatformAdmin, PlatformLogin } from "@occasio/contracts";
import { and, eq, type SQL, sql } from "drizzle-orm";
import { Database } from "@/database/database.js";
import { platformAdmins } from "@/database/schema.js";
import { hashPassword, isCorrectPassword } from "@/login/password-hash.js";
import { recordPlatformActivity } from "./platform-activity-log.js";

/** A person together with what their session needs to know. */
export interface AdminLogin {
  admin: PlatformAdmin;
  loginVersion: number;
}

@Injectable()
export class PlatformAdminService {
  constructor(@Inject(Database) private readonly database: Database) {}

  /** Null when anything is wrong, without saying what. */
  async findByLogin({ email, password }: PlatformLogin): Promise<AdminLogin | null> {
    const row = await this.findActive(eq(platformAdmins.email, email));
    const isCorrect = await isCorrectPassword(password, row?.passwordHash);
    return row && isCorrect ? toLogin(row) : null;
  }

  /** Null once the person was switched off, or their password changed since they logged in. */
  async findBySession(adminId: string, loginVersion: number): Promise<PlatformAdmin | null> {
    const row = await this.findActive(
      and(eq(platformAdmins.id, adminId), eq(platformAdmins.loginVersion, loginVersion)),
    );
    return row ? toLogin(row).admin : null;
  }

  /** Null when the current password is wrong. All open logins end. */
  async changePassword(
    adminId: string,
    { currentPassword, newPassword }: ChangePassword,
  ): Promise<AdminLogin | null> {
    const row = await this.findActive(eq(platformAdmins.id, adminId));
    if (!row || !(await isCorrectPassword(currentPassword, row.passwordHash))) return null;

    const passwordHash = await hashPassword(newPassword);
    return this.database.forPlatform(async (transaction) => {
      const [changed] = await transaction
        .update(platformAdmins)
        .set({
          passwordHash,
          mustChangePassword: false,
          loginVersion: sql`${platformAdmins.loginVersion} + 1`,
        })
        // The password may have been reset from the server meanwhile.
        .where(
          and(eq(platformAdmins.id, adminId), eq(platformAdmins.loginVersion, row.loginVersion)),
        )
        .returning();
      if (!changed) return null;
      await recordPlatformActivity(transaction, { adminId, action: "admin.password_changed" });
      return toLogin(changed);
    });
  }

  /**
   * Adds someone to the team, or gives them a new password when they are on it already.
   * Only for the command line, so that no web page can ever create such an account.
   */
  async saveWithPassword(name: string, email: string, password: string): Promise<void> {
    const passwordHash = await hashPassword(password);
    await this.database.forPlatform((transaction) =>
      transaction
        .insert(platformAdmins)
        .values({ name, email, passwordHash })
        .onConflictDoUpdate({
          target: platformAdmins.email,
          set: {
            name,
            passwordHash,
            mustChangePassword: true,
            isActive: true,
            loginVersion: sql`${platformAdmins.loginVersion} + 1`,
          },
        }),
    );
  }

  private async findActive(condition: SQL | undefined) {
    const [row] = await this.database.forPlatform((transaction) =>
      transaction
        .select()
        .from(platformAdmins)
        .where(and(eq(platformAdmins.isActive, true), condition)),
    );
    return row;
  }
}

/** Lists each field by name, so a private one can never slip out by being added later. */
function toLogin(row: typeof platformAdmins.$inferSelect): AdminLogin {
  const { id, name, email, mustChangePassword, loginVersion } = row;
  return { admin: { id, name, email, mustChangePassword }, loginVersion };
}

import { Inject, Injectable } from "@nestjs/common";
import { type PasswordLogin, permissionSchema, type StaffProfile } from "@occasio/contracts";
import { and, eq, or, type SQL } from "drizzle-orm";
import { Database } from "@/database/database.js";
import { staffMembers } from "@/database/schema.js";
import { isCorrectPassword } from "@/login/password-hash.js";

@Injectable()
export class StaffService {
  constructor(@Inject(Database) private readonly database: Database) {}

  /** Null when anything is wrong, without saying what. */
  async findByLogin(organizationId: string, login: PasswordLogin): Promise<StaffProfile | null> {
    const staff = await this.findActive(
      organizationId,
      or(eq(staffMembers.phone, login.identifier), eq(staffMembers.email, login.identifier)),
    );
    const isCorrect = await isCorrectPassword(login.password, staff?.passwordHash);
    return staff && isCorrect ? toProfile(staff) : null;
  }

  async findById(organizationId: string, staffId: string): Promise<StaffProfile | null> {
    const staff = await this.findActive(organizationId, eq(staffMembers.id, staffId));
    return staff ? toProfile(staff) : null;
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

/** Lists each field by name, so a private one can never slip out by being added later. */
function toProfile(staff: typeof staffMembers.$inferSelect): StaffProfile {
  return {
    id: staff.id,
    name: staff.name,
    phone: staff.phone,
    email: staff.email,
    role: staff.role,
    // The owner always has every permission, so nobody can lock them out.
    permissions: staff.role === "owner" ? permissionSchema.options : staff.permissions,
  };
}

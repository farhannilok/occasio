import { Inject, Injectable } from "@nestjs/common";
import type { GuestProfile } from "@occasio/contracts";
import { eq } from "drizzle-orm";
import { Database } from "@/database/database.js";
import { guests } from "@/database/schema.js";

const PROFILE_COLUMNS = {
  id: guests.id,
  name: guests.name,
  phone: guests.phone,
  email: guests.email,
};

@Injectable()
export class GuestService {
  constructor(@Inject(Database) private readonly database: Database) {}

  findById(organizationId: string, guestId: string): Promise<GuestProfile | null> {
    return this.findOne(organizationId, eq(guests.id, guestId));
  }

  findByEmail(organizationId: string, email: string): Promise<GuestProfile | null> {
    return this.findOne(organizationId, eq(guests.email, email));
  }

  /** The first login with a phone number creates the account. There is no sign-up form. */
  async findOrCreateByPhone(organizationId: string, phone: string): Promise<GuestProfile | null> {
    await this.database.forOrganization(organizationId, (transaction) =>
      transaction.insert(guests).values({ organizationId, phone }).onConflictDoNothing(),
    );
    return this.findOne(organizationId, eq(guests.phone, phone));
  }

  private async findOne(
    organizationId: string,
    condition: ReturnType<typeof eq>,
  ): Promise<GuestProfile | null> {
    const [guest] = await this.database.forOrganization(organizationId, (transaction) =>
      transaction.select(PROFILE_COLUMNS).from(guests).where(condition),
    );
    return guest ?? null;
  }
}

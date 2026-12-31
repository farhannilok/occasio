import type { Transaction } from "@/database/database.js";
import { platformActivityLog } from "@/database/schema.js";

type PlatformAction =
  | "admin.password_changed"
  | "organization.created"
  | "organization.reactivated"
  | "organization.suspended"
  | "owner.password_reset"
  | "owner.updated";

interface PlatformActivity {
  adminId: string;
  action: PlatformAction;
  organizationId?: string;
  details?: object;
}

/** Saved together with the change itself, or not at all. */
export async function recordPlatformActivity(
  transaction: Transaction,
  { details = {}, ...activity }: PlatformActivity,
): Promise<void> {
  await transaction.insert(platformActivityLog).values({ ...activity, details });
}

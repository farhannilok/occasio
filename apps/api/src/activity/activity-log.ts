import type { Transaction } from "@/database/database.js";
import { activityLog } from "@/database/schema.js";

type Action =
  | "event.created"
  | "event.updated"
  | "event.status_changed"
  | "event.deadline_changed"
  | "event.image_changed"
  | "event.requested_details_changed"
  | "guest.photo_removed"
  | "organization.updated"
  | "organization.logo_changed"
  | "staff.created"
  | "staff.updated"
  | "staff.switched_on"
  | "staff.switched_off"
  | "staff.password_reset"
  | "staff.password_changed"
  | "staff.login_unlocked"
  | "ticket.entered"
  | "ticket.entry_undone"
  | "ticket.goodies_given"
  | "ticket.goodies_undone"
  | "ticket_type.created"
  | "ticket_type.updated";

/** The staff member behind a request. */
export interface Actor {
  organizationId: string;
  staffId: string;
}

/**
 * Takes the transaction of the change itself, so a change and its record are saved
 * together or not at all.
 */
export async function recordActivity(
  transaction: Transaction,
  { organizationId, staffId }: Actor,
  action: Action,
  subjectId: string,
  details: object = {},
): Promise<void> {
  await transaction
    .insert(activityLog)
    .values({ organizationId, staffId, action, subjectId, details });
}

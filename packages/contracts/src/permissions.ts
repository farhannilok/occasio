import { z } from "zod";

export const permissionSchema = z.enum([
  "events.manage",
  "countdown.manage",
  "registrations.view",
  "payments.view",
  "tickets.check_in",
  "organization.manage",
  "staff.manage",
]);
export type Permission = z.infer<typeof permissionSchema>;

export const staffRoleSchema = z.enum(["owner", "admin", "moderator", "gate"]);
export type StaffRole = z.infer<typeof staffRoleSchema>;

/** Starting point for each role. The owner can then switch single permissions on or off. */
export const DEFAULT_PERMISSIONS: Record<StaffRole, Permission[]> = {
  owner: permissionSchema.options,
  admin: permissionSchema.options,
  moderator: ["countdown.manage", "registrations.view", "tickets.check_in"],
  gate: ["tickets.check_in"],
};

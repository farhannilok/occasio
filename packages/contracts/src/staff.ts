import { z } from "zod";
import { permissionSchema, staffRoleSchema } from "./permissions.js";

/** A logged-in staff member, as their own screens see them. */
export const staffProfileSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  phone: z.string(),
  email: z.string(),
  role: staffRoleSchema,
  permissions: z.array(permissionSchema),
});
export type StaffProfile = z.infer<typeof staffProfileSchema>;

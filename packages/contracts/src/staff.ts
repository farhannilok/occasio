import { z } from "zod";
import { passwordLoginSchema } from "./auth.js";
import { emailSchema, phoneSchema } from "./contact.js";
import { newPasswordSchema } from "./password.js";
import { permissionSchema, staffRoleSchema } from "./permissions.js";

/** A logged-in staff member, as their own screens see them. */
export const staffProfileSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  phone: z.string(),
  email: z.string(),
  role: staffRoleSchema,
  permissions: z.array(permissionSchema),
  /** True after someone else chose the password. Nothing else works until it is changed. */
  mustChangePassword: z.boolean(),
});
export type StaffProfile = z.infer<typeof staffProfileSchema>;

/** A colleague, as people who manage the staff see them. */
export const staffMemberSchema = staffProfileSchema.extend({
  isActive: z.boolean(),
  /** Locked somewhere after too many wrong passwords. */
  isLoginLocked: z.boolean(),
  /** False for yourself, the owner, and anyone who may do more than you. */
  canBeManaged: z.boolean(),
});
export type StaffMember = z.infer<typeof staffMemberSchema>;

/** The owner is chosen together with the organization, never here. */
export const assignableRoleSchema = staffRoleSchema.exclude(["owner"]);

export const staffMemberDetailsSchema = z.object({
  name: z.string().trim().min(1).max(100),
  phone: phoneSchema,
  email: emailSchema,
  role: assignableRoleSchema,
  permissions: z
    .array(permissionSchema)
    .max(permissionSchema.options.length)
    .transform((permissions) => [...new Set(permissions)]),
});
export type StaffMemberDetails = z.infer<typeof staffMemberDetailsSchema>;

export const staffMemberStatusSchema = z.object({ isActive: z.boolean() });
export type StaffMemberStatus = z.infer<typeof staffMemberStatusSchema>;

/** The only time a password leaves the server. It is not stored in a readable form. */
export const temporaryPasswordSchema = z.object({
  memberId: z.uuid(),
  temporaryPassword: z.string(),
});
export type TemporaryPassword = z.infer<typeof temporaryPasswordSchema>;

export const changePasswordSchema = z
  .object({
    currentPassword: passwordLoginSchema.shape.password,
    newPassword: newPasswordSchema,
  })
  .refine(({ currentPassword, newPassword }) => currentPassword !== newPassword, {
    message: "The new password is the same as the old one",
    path: ["newPassword"],
  });
export type ChangePassword = z.infer<typeof changePasswordSchema>;

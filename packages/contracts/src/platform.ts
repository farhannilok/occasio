import { z } from "zod";
import { passwordLoginSchema } from "./auth.js";
import { emailSchema } from "./contact.js";
import { organizationDetailsSchema, slugSchema } from "./organization.js";
import { staffMemberDetailsSchema } from "./staff.js";

/** The Occasio team logs in with an email only. */
export const platformLoginSchema = z.object({
  email: emailSchema,
  password: passwordLoginSchema.shape.password,
});
export type PlatformLogin = z.infer<typeof platformLoginSchema>;

/** A member of the Occasio team, as their own screens see them. */
export const platformAdminSchema = z.object({
  id: z.uuid(),
  name: z.string(),
  email: z.string(),
  mustChangePassword: z.boolean(),
});
export type PlatformAdmin = z.infer<typeof platformAdminSchema>;

/** The person who runs an organization, as far as the Occasio team may change them. */
export const ownerDetailsSchema = staffMemberDetailsSchema.pick({
  name: true,
  phone: true,
  email: true,
});
export type OwnerDetails = z.infer<typeof ownerDetailsSchema>;

/** The names of the organization, its address, and the person who runs it. */
export const createOrganizationSchema = organizationDetailsSchema
  .omit({ contactPhone: true, contactEmail: true })
  .extend({
    slug: slugSchema,
    owner: ownerDetailsSchema,
  });
export type CreateOrganization = z.infer<typeof createOrganizationSchema>;

/** The only time the owner's first password leaves the server. */
export const createdOrganizationSchema = z.object({
  organizationId: z.uuid(),
  temporaryPassword: z.string(),
});
export type CreatedOrganization = z.infer<typeof createdOrganizationSchema>;

export const organizationStatusSchema = z.enum(["active", "suspended"]);

/** An organization in the list of all of them. Nothing about its guests. */
export const listedOrganizationSchema = z.object({
  id: z.uuid(),
  slug: z.string(),
  nameBn: z.string(),
  nameEn: z.string(),
  status: organizationStatusSchema,
  ownerName: z.string().nullable(),
  eventCount: z.number().int(),
  /** Only the confirmed ones. */
  registrationCount: z.number().int(),
  /** Those of the last 30 days. */
  recentRegistrationCount: z.number().int(),
  createdAt: z.iso.datetime(),
});
export type ListedOrganization = z.infer<typeof listedOrganizationSchema>;

export const changeOrganizationStatusSchema = z.object({ status: organizationStatusSchema });
export type ChangeOrganizationStatus = z.infer<typeof changeOrganizationStatusSchema>;

/** One organization, with what the Occasio team needs to help it. */
export const managedOrganizationSchema = listedOrganizationSchema.omit({ ownerName: true }).extend({
  contactPhone: z.string().nullable(),
  contactEmail: z.string().nullable(),
  owner: z.object({
    name: z.string(),
    phone: z.string(),
    email: z.string(),
    /** True until the first login with a password of their own. */
    mustChangePassword: z.boolean(),
    isLoginLocked: z.boolean(),
  }),
});
export type ManagedOrganization = z.infer<typeof managedOrganizationSchema>;

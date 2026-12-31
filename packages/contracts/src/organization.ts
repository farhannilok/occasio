import { z } from "zod";
import { emailSchema, phoneSchema } from "./contact.js";

/** Addresses Occasio uses itself, or that someone could use to pretend to be us. */
const RESERVED_SLUGS = [
  "admin",
  "api",
  "app",
  "assets",
  "billing",
  "help",
  "login",
  "mail",
  "occasio",
  "pay",
  "secure",
  "status",
  "support",
  "www",
];

/** The first part of an organization's address: "adsn" in adsn.occasio.io. */
export const slugSchema = z
  .string()
  .regex(/^[a-z0-9][a-z0-9-]{0,38}[a-z0-9]$/)
  .refine((slug) => !RESERVED_SLUGS.includes(slug));

const fullNameSchema = z.string().trim().min(2).max(120);
const shortNameSchema = z.string().trim().min(1).max(24);

/** What the organization may change about itself. The address is not part of it. */
export const organizationDetailsSchema = z.object({
  nameBn: fullNameSchema,
  nameEn: fullNameSchema,
  /** For places with little room, such as the top of a page: "ADSN". */
  shortNameBn: shortNameSchema,
  shortNameEn: shortNameSchema,
  contactPhone: phoneSchema.nullable(),
  contactEmail: emailSchema.nullable(),
});
export type OrganizationDetails = z.infer<typeof organizationDetailsSchema>;

/** What any visitor may know about an organization. */
export const organizationSchema = organizationDetailsSchema.extend({
  slug: slugSchema,
  logoImageId: z.uuid().nullable(),
});
export type Organization = z.infer<typeof organizationSchema>;

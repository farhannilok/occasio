import { z } from "zod";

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

/** What any visitor may know about an organization. */
export const organizationSchema = z.object({
  slug: slugSchema,
  nameBn: z.string(),
  nameEn: z.string(),
  contactPhone: z.string().nullable(),
  contactEmail: z.string().nullable(),
});
export type Organization = z.infer<typeof organizationSchema>;

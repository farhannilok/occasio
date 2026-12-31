import { type Permission, staffRoleSchema } from "@occasio/contracts";
import { type SQL, sql } from "drizzle-orm";
import {
  boolean,
  pgEnum,
  pgPolicy,
  pgRole,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";

/** Created by infrastructure/docker/postgres/create-roles.sh, not by a migration. */
const appRole = pgRole("occasio_app").existing();
const platformRole = pgRole("occasio_platform").existing();

/**
 * The organization the current transaction works for, set by Database.forOrganization.
 * When nothing set it, this is NULL. NULL never equals any id, so no rows are found:
 * forgetting it shows an empty page instead of another organization's data.
 */
const currentOrganizationId = sql`nullif(current_setting('app.organization_id', true), '')::uuid`;

/** Row-level security: organizations reach only their own rows, the platform reaches all. */
function isolationPolicies(organizationId: SQL) {
  const isOwnRow = sql`${organizationId} = ${currentOrganizationId}`;
  return [
    pgPolicy("organization_reaches_own_rows", {
      to: appRole,
      using: isOwnRow,
      withCheck: isOwnRow,
    }),
    pgPolicy("platform_reaches_all_rows", {
      to: platformRole,
      using: sql`true`,
      withCheck: sql`true`,
    }),
  ];
}

const id = uuid("id").primaryKey().defaultRandom();
const createdAt = timestamp("created_at", { withTimezone: true }).notNull().defaultNow();

export const organizationStatus = pgEnum("organization_status", ["active", "suspended"]);

export const organizations = pgTable(
  "organizations",
  {
    id,
    /** The first part of the address: "adsn" in adsn.occasio.io. */
    slug: text("slug").notNull().unique(),
    nameBn: text("name_bn").notNull(),
    nameEn: text("name_en").notNull(),
    contactPhone: text("contact_phone"),
    contactEmail: text("contact_email"),
    status: organizationStatus("status").notNull().default("active"),
    createdAt,
  },
  () => isolationPolicies(sql`id`),
);

export const guests = pgTable(
  "guests",
  {
    id,
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    phone: text("phone").notNull(),
    /** Saved only after the guest proves it is theirs, because it can be used to log in. */
    email: text("email"),
    name: text("name"),
    createdAt,
  },
  (table) => [
    // One person has a separate account in each organization.
    unique().on(table.organizationId, table.phone),
    unique().on(table.organizationId, table.email),
    ...isolationPolicies(sql`organization_id`),
  ],
);

export const staffRole = pgEnum("staff_role", staffRoleSchema.enum);

export const staffMembers = pgTable(
  "staff_members",
  {
    id,
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    name: text("name").notNull(),
    phone: text("phone").notNull(),
    email: text("email").notNull(),
    passwordHash: text("password_hash").notNull(),
    role: staffRole("role").notNull(),
    permissions: text("permissions").array().$type<Permission[]>().notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt,
  },
  (table) => [
    // The same person may work for two organizations, but only once in each.
    unique().on(table.organizationId, table.phone),
    unique().on(table.organizationId, table.email),
    ...isolationPolicies(sql`organization_id`),
  ],
);

import {
  clothingSizeSchema,
  eventStatusSchema,
  type Goody,
  organizationStatusSchema,
  type Permission,
  paymentMethodSchema,
  type RequestedDetails,
  registrationStatusSchema,
  staffRoleSchema,
} from "@occasio/contracts";
import { type SQL, sql } from "drizzle-orm";
import {
  boolean,
  check,
  foreignKey,
  index,
  integer,
  jsonb,
  pgEnum,
  pgPolicy,
  pgRole,
  pgTable,
  text,
  timestamp,
  unique,
  uniqueIndex,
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

export const organizationStatus = pgEnum("organization_status", organizationStatusSchema.enum);

export const organizations = pgTable(
  "organizations",
  {
    id,
    /** The first part of the address: "adsn" in adsn.occasio.io. */
    slug: text("slug").notNull().unique(),
    nameBn: text("name_bn").notNull(),
    nameEn: text("name_en").notNull(),
    shortNameBn: text("short_name_bn").notNull(),
    shortNameEn: text("short_name_en").notNull(),
    /** Points at a file in the image storage, not at a row. */
    logoImageId: uuid("logo_image_id"),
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
    nickname: text("nickname"),
    /** Unlike the email above, nobody proved that this one is theirs. */
    contactEmail: text("contact_email"),
    designation: text("designation"),
    workplace: text("workplace"),
    institute: text("institute"),
    photoImageId: uuid("photo_image_id"),
    createdAt,
  },
  (table) => [
    // One person has a separate account in each organization.
    unique().on(table.organizationId, table.phone),
    unique().on(table.organizationId, table.email),
    // Lets a registration point at a guest together with their organization.
    unique().on(table.organizationId, table.id),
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
    mustChangePassword: boolean("must_change_password").notNull().default(false),
    /** Counting up ends every open login of this person. */
    loginVersion: integer("login_version").notNull().default(1),
    isActive: boolean("is_active").notNull().default(true),
    createdAt,
  },
  (table) => [
    // The same person may work for two organizations, but only once in each.
    unique().on(table.organizationId, table.phone),
    unique().on(table.organizationId, table.email),
    uniqueIndex("staff_members_one_owner").on(table.organizationId).where(sql`role = 'owner'`),
    ...isolationPolicies(sql`organization_id`),
    // The Occasio team helps an organization's owner. Other staff are not its business.
    pgPolicy("platform_changes_only_owners", {
      as: "restrictive",
      for: "update",
      to: platformRole,
      using: sql`role = 'owner'`,
      withCheck: sql`role = 'owner'`,
    }),
  ],
);

const moment = (name: string) => timestamp(name, { withTimezone: true });

export const eventStatus = pgEnum("event_status", eventStatusSchema.enum);

const NOTHING_REQUESTED: RequestedDetails = {
  photo: "hidden",
  nickname: "hidden",
  email: "hidden",
  profession: "hidden",
  institute: "hidden",
};

export const events = pgTable(
  "events",
  {
    id,
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    slug: text("slug").notNull(),
    titleBn: text("title_bn").notNull(),
    titleEn: text("title_en").notNull(),
    taglineBn: text("tagline_bn").notNull(),
    taglineEn: text("tagline_en").notNull(),
    descriptionBn: text("description_bn").notNull(),
    descriptionEn: text("description_en").notNull(),
    venueBn: text("venue_bn").notNull(),
    venueEn: text("venue_en").notNull(),
    startsAt: moment("starts_at").notNull(),
    endsAt: moment("ends_at").notNull(),
    /** The only source of the countdown. Registration checks it again on the server. */
    registrationClosesAt: moment("registration_closes_at").notNull(),
    status: eventStatus("status").notNull().default("draft"),
    requestedDetails: jsonb("requested_details")
      .$type<RequestedDetails>()
      .notNull()
      .default(NOTHING_REQUESTED),
    bannerImageId: uuid("banner_image_id"),
    posterImageId: uuid("poster_image_id"),
    createdAt,
  },
  (table) => [
    unique().on(table.organizationId, table.slug),
    // Lets other tables point at an event together with its organization.
    unique().on(table.organizationId, table.id),
    check("event_ends_after_it_starts", sql`ends_at > starts_at`),
    check("registration_closes_before_the_end", sql`registration_closes_at <= ends_at`),
    ...isolationPolicies(sql`organization_id`),
  ],
);

export const ticketTypes = pgTable(
  "ticket_types",
  {
    id,
    organizationId: uuid("organization_id").notNull(),
    eventId: uuid("event_id").notNull(),
    nameBn: text("name_bn").notNull(),
    nameEn: text("name_en").notNull(),
    descriptionBn: text("description_bn").notNull(),
    descriptionEn: text("description_en").notNull(),
    pricePaisa: integer("price_paisa").notNull(),
    capacity: integer("capacity").notNull(),
    goodies: jsonb("goodies").$type<Goody[]>().notNull().default([]),
    isActive: boolean("is_active").notNull(),
    createdAt,
  },
  (table) => [
    // Row-level security does not check links between tables. Including the organization
    // makes it impossible to attach a ticket to another organization's event.
    foreignKey({
      columns: [table.organizationId, table.eventId],
      foreignColumns: [events.organizationId, events.id],
    }),
    index().on(table.eventId),
    // Lets a registration prove that its ticket belongs to its event.
    unique().on(table.organizationId, table.eventId, table.id),
    check("price_is_not_negative", sql`price_paisa >= 0`),
    check("capacity_is_positive", sql`capacity > 0`),
    ...isolationPolicies(sql`organization_id`),
  ],
);

export const registrationStatus = pgEnum("registration_status", registrationStatusSchema.enum);

/** One or more tickets for an event that are paid for together. */
export const registrations = pgTable(
  "registrations",
  {
    id,
    organizationId: uuid("organization_id").notNull(),
    eventId: uuid("event_id").notNull(),
    guestId: uuid("guest_id").notNull(),
    amountPaisa: integer("amount_paisa").notNull(),
    status: registrationStatus("status").notNull(),
    reservedUntil: moment("reserved_until").notNull(),
    confirmedAt: moment("confirmed_at"),
    createdAt,
  },
  (table) => [
    foreignKey({
      columns: [table.organizationId, table.eventId],
      foreignColumns: [events.organizationId, events.id],
    }),
    foreignKey({
      columns: [table.organizationId, table.guestId],
      foreignColumns: [guests.organizationId, guests.id],
    }),
    unique().on(table.organizationId, table.id),
    // Lets a ticket prove that its registration is for the same event.
    unique().on(table.organizationId, table.eventId, table.id),
    // A guest pays for one choice at a time.
    uniqueIndex("one_unpaid_per_guest")
      .on(table.eventId, table.guestId)
      .where(sql`status = 'pending'`),
    index().on(table.guestId),
    ...isolationPolicies(sql`organization_id`),
  ],
);

export const clothingSize = pgEnum("clothing_size", clothingSizeSchema.enum);

/** The entry of one person. */
export const tickets = pgTable(
  "tickets",
  {
    id,
    organizationId: uuid("organization_id").notNull(),
    eventId: uuid("event_id").notNull(),
    registrationId: uuid("registration_id").notNull(),
    ticketTypeId: uuid("ticket_type_id").notNull(),
    /** Keeps the order in which the guest entered the names. */
    position: integer("position").notNull(),
    attendeeName: text("attendee_name").notNull(),
    /** True for the guest's own ticket, which can carry their photo. */
    isForGuest: boolean("is_for_guest").notNull().default(false),
    /** The price at the moment of registering. A later change does not touch it. */
    pricePaisa: integer("price_paisa").notNull(),
    /** Copied from the ticket type, so a later change never breaks a promise. */
    goodies: jsonb("goodies").$type<Goody[]>().notNull().default([]),
    size: clothingSize("size"),
    /** Empty until the registration is paid for. */
    code: text("code"),
    enteredAt: moment("entered_at"),
    enteredBy: uuid("entered_by").references(() => staffMembers.id),
    /** Which press of the button did it, so that trying again is not a second entry. */
    entryAttemptId: uuid("entry_attempt_id"),
    goodiesGivenAt: moment("goodies_given_at"),
    goodiesGivenBy: uuid("goodies_given_by").references(() => staffMembers.id),
    goodiesAttemptId: uuid("goodies_attempt_id"),
    createdAt,
  },
  (table) => [
    foreignKey({
      columns: [table.organizationId, table.eventId, table.registrationId],
      foreignColumns: [registrations.organizationId, registrations.eventId, registrations.id],
    }),
    foreignKey({
      columns: [table.organizationId, table.eventId, table.ticketTypeId],
      foreignColumns: [ticketTypes.organizationId, ticketTypes.eventId, ticketTypes.id],
    }),
    unique().on(table.organizationId, table.code),
    index().on(table.registrationId),
    index().on(table.ticketTypeId),
    ...isolationPolicies(sql`organization_id`),
    check(
      "only_paid_tickets_are_used",
      sql`code is not null or (entered_at is null and goodies_given_at is null)`,
    ),
    // An unpaid choice can be replaced. A ticket that was paid for can never be deleted.
    pgPolicy("only_unpaid_tickets_can_be_deleted", {
      as: "restrictive",
      for: "delete",
      to: appRole,
      using: sql`code is null`,
    }),
  ],
);

export const paymentMethod = pgEnum("payment_method", paymentMethodSchema.enum);
export const paymentStatus = pgEnum("payment_status", ["started", "succeeded", "failed"]);

/** Every attempt to pay, including the failed ones. */
export const payments = pgTable(
  "payments",
  {
    id,
    organizationId: uuid("organization_id").notNull(),
    registrationId: uuid("registration_id").notNull(),
    method: paymentMethod("method").notNull(),
    amountPaisa: integer("amount_paisa").notNull(),
    status: paymentStatus("status").notNull().default("started"),
    isDemo: boolean("is_demo").notNull(),
    createdAt,
    finishedAt: moment("finished_at"),
  },
  (table) => [
    foreignKey({
      columns: [table.organizationId, table.registrationId],
      foreignColumns: [registrations.organizationId, registrations.id],
    }),
    index().on(table.registrationId),
    // Nobody can pay twice for the same place.
    uniqueIndex("one_success_per_registration")
      .on(table.registrationId)
      .where(sql`status = 'succeeded'`),
    ...isolationPolicies(sql`organization_id`),
  ],
);

/** Who changed what, and when. The app may add to it but never edit or delete. */
export const activityLog = pgTable(
  "activity_log",
  {
    id,
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id),
    staffId: uuid("staff_id")
      .notNull()
      .references(() => staffMembers.id),
    action: text("action").notNull(),
    subjectId: uuid("subject_id").notNull(),
    details: jsonb("details").notNull(),
    createdAt,
  },
  (table) => [
    index().on(table.organizationId, table.createdAt),
    ...isolationPolicies(sql`organization_id`),
  ],
);

/** Only the platform's database account has any access, so organizations cannot see it. */
const platformOnlyPolicy = () =>
  pgPolicy("platform_reaches_all_rows", {
    to: platformRole,
    using: sql`true`,
    withCheck: sql`true`,
  });

/** The Occasio team. There is no page to sign up: see create-platform-admin.ts. */
export const platformAdmins = pgTable(
  "platform_admins",
  {
    id,
    name: text("name").notNull(),
    email: text("email").notNull().unique(),
    passwordHash: text("password_hash").notNull(),
    mustChangePassword: boolean("must_change_password").notNull().default(true),
    /** Counting up ends every open login of this person. */
    loginVersion: integer("login_version").notNull().default(1),
    isActive: boolean("is_active").notNull().default(true),
    createdAt,
  },
  () => [platformOnlyPolicy()],
);

/** What the Occasio team did. An organization's own log stays with the organization. */
export const platformActivityLog = pgTable(
  "platform_activity_log",
  {
    id,
    adminId: uuid("admin_id")
      .notNull()
      .references(() => platformAdmins.id),
    action: text("action").notNull(),
    /** Empty when it was not about an organization. */
    organizationId: uuid("organization_id").references(() => organizations.id),
    details: jsonb("details").notNull(),
    createdAt,
  },
  (table) => [index().on(table.createdAt), platformOnlyPolicy()],
);

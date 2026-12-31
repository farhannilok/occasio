CREATE TYPE "public"."event_status" AS ENUM('draft', 'published');--> statement-breakpoint
CREATE TABLE "activity_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"staff_id" uuid NOT NULL,
	"action" text NOT NULL,
	"subject_id" uuid NOT NULL,
	"details" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "activity_log" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"slug" text NOT NULL,
	"title_bn" text NOT NULL,
	"title_en" text NOT NULL,
	"tagline_bn" text NOT NULL,
	"tagline_en" text NOT NULL,
	"description_bn" text NOT NULL,
	"description_en" text NOT NULL,
	"venue_bn" text NOT NULL,
	"venue_en" text NOT NULL,
	"starts_at" timestamp with time zone NOT NULL,
	"ends_at" timestamp with time zone NOT NULL,
	"registration_closes_at" timestamp with time zone NOT NULL,
	"status" "event_status" DEFAULT 'draft' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "events_organization_id_slug_unique" UNIQUE("organization_id","slug"),
	CONSTRAINT "events_organization_id_id_unique" UNIQUE("organization_id","id"),
	CONSTRAINT "event_ends_after_it_starts" CHECK (ends_at > starts_at),
	CONSTRAINT "registration_closes_before_the_end" CHECK (registration_closes_at <= ends_at)
);
--> statement-breakpoint
ALTER TABLE "events" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ticket_types" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"name_bn" text NOT NULL,
	"name_en" text NOT NULL,
	"description_bn" text NOT NULL,
	"description_en" text NOT NULL,
	"price_paisa" integer NOT NULL,
	"capacity" integer NOT NULL,
	"is_active" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "price_is_not_negative" CHECK (price_paisa >= 0),
	CONSTRAINT "capacity_is_positive" CHECK (capacity > 0)
);
--> statement-breakpoint
ALTER TABLE "ticket_types" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_log" ADD CONSTRAINT "activity_log_staff_id_staff_members_id_fk" FOREIGN KEY ("staff_id") REFERENCES "public"."staff_members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ticket_types" ADD CONSTRAINT "ticket_types_organization_id_event_id_events_organization_id_id_fk" FOREIGN KEY ("organization_id","event_id") REFERENCES "public"."events"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_log_organization_id_created_at_index" ON "activity_log" USING btree ("organization_id","created_at");--> statement-breakpoint
CREATE INDEX "ticket_types_event_id_index" ON "ticket_types" USING btree ("event_id");--> statement-breakpoint
CREATE POLICY "organization_reaches_own_rows" ON "activity_log" AS PERMISSIVE FOR ALL TO "occasio_app" USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid) WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "platform_reaches_all_rows" ON "activity_log" AS PERMISSIVE FOR ALL TO "occasio_platform" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "organization_reaches_own_rows" ON "events" AS PERMISSIVE FOR ALL TO "occasio_app" USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid) WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "platform_reaches_all_rows" ON "events" AS PERMISSIVE FOR ALL TO "occasio_platform" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "organization_reaches_own_rows" ON "ticket_types" AS PERMISSIVE FOR ALL TO "occasio_app" USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid) WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "platform_reaches_all_rows" ON "ticket_types" AS PERMISSIVE FOR ALL TO "occasio_platform" USING (true) WITH CHECK (true);--> statement-breakpoint
-- Added by hand. Nothing here can be deleted: people may already hold a ticket for it.
GRANT SELECT, INSERT, UPDATE ON "events", "ticket_types" TO "occasio_app";--> statement-breakpoint
-- No UPDATE, so nobody can rewrite history.
GRANT SELECT, INSERT ON "activity_log" TO "occasio_app";

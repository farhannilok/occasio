CREATE TYPE "public"."payment_method" AS ENUM('bkash', 'nagad', 'rocket', 'card', 'bank');--> statement-breakpoint
CREATE TYPE "public"."payment_status" AS ENUM('started', 'succeeded', 'failed');--> statement-breakpoint
CREATE TYPE "public"."registration_status" AS ENUM('pending', 'confirmed');--> statement-breakpoint
CREATE TABLE "payments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"registration_id" uuid NOT NULL,
	"method" "payment_method" NOT NULL,
	"amount_paisa" integer NOT NULL,
	"status" "payment_status" DEFAULT 'started' NOT NULL,
	"is_demo" boolean NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"finished_at" timestamp with time zone
);--> statement-breakpoint
ALTER TABLE "payments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "registrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"ticket_type_id" uuid NOT NULL,
	"guest_id" uuid NOT NULL,
	"attendee_name" text NOT NULL,
	"amount_paisa" integer NOT NULL,
	"status" "registration_status" NOT NULL,
	"reserved_until" timestamp with time zone NOT NULL,
	"ticket_code" text,
	"confirmed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "registrations_event_id_guest_id_unique" UNIQUE("event_id","guest_id"),
	CONSTRAINT "registrations_organization_id_ticket_code_unique" UNIQUE("organization_id","ticket_code"),
	CONSTRAINT "registrations_organization_id_id_unique" UNIQUE("organization_id","id"),
	CONSTRAINT "ticket_exists_only_when_confirmed" CHECK ((status = 'confirmed') = (ticket_code is not null))
);--> statement-breakpoint
ALTER TABLE "registrations" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
-- Moved up by hand: the links below can only point at something unique.
ALTER TABLE "guests" ADD CONSTRAINT "guests_organization_id_id_unique" UNIQUE("organization_id","id");--> statement-breakpoint
ALTER TABLE "ticket_types" ADD CONSTRAINT "ticket_types_organization_id_event_id_id_unique" UNIQUE("organization_id","event_id","id");--> statement-breakpoint
ALTER TABLE "payments" ADD CONSTRAINT "payments_organization_id_registration_id_registrations_organization_id_id_fk" FOREIGN KEY ("organization_id","registration_id") REFERENCES "public"."registrations"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_organization_id_event_id_ticket_type_id_ticket_types_organization_id_event_id_id_fk" FOREIGN KEY ("organization_id","event_id","ticket_type_id") REFERENCES "public"."ticket_types"("organization_id","event_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_organization_id_guest_id_guests_organization_id_id_fk" FOREIGN KEY ("organization_id","guest_id") REFERENCES "public"."guests"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "payments_registration_id_index" ON "payments" USING btree ("registration_id");--> statement-breakpoint
CREATE UNIQUE INDEX "one_success_per_registration" ON "payments" USING btree ("registration_id") WHERE status = 'succeeded';--> statement-breakpoint
CREATE INDEX "registrations_ticket_type_id_index" ON "registrations" USING btree ("ticket_type_id");--> statement-breakpoint
CREATE INDEX "registrations_guest_id_index" ON "registrations" USING btree ("guest_id");--> statement-breakpoint
CREATE POLICY "organization_reaches_own_rows" ON "payments" AS PERMISSIVE FOR ALL TO "occasio_app" USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid) WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "platform_reaches_all_rows" ON "payments" AS PERMISSIVE FOR ALL TO "occasio_platform" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "organization_reaches_own_rows" ON "registrations" AS PERMISSIVE FOR ALL TO "occasio_app" USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid) WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "platform_reaches_all_rows" ON "registrations" AS PERMISSIVE FOR ALL TO "occasio_platform" USING (true) WITH CHECK (true);--> statement-breakpoint
-- Added by hand. Neither can be deleted: they are the record of who paid for what.
GRANT SELECT, INSERT, UPDATE ON "registrations", "payments" TO "occasio_app";

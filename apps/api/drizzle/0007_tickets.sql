CREATE TABLE "tickets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"event_id" uuid NOT NULL,
	"registration_id" uuid NOT NULL,
	"ticket_type_id" uuid NOT NULL,
	"position" integer NOT NULL,
	"attendee_name" text NOT NULL,
	"price_paisa" integer NOT NULL,
	"code" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tickets_organization_id_code_unique" UNIQUE("organization_id","code")
);--> statement-breakpoint
ALTER TABLE "tickets" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "registrations" DROP CONSTRAINT "registrations_event_id_guest_id_unique";--> statement-breakpoint
ALTER TABLE "registrations" DROP CONSTRAINT "registrations_organization_id_ticket_code_unique";--> statement-breakpoint
ALTER TABLE "registrations" DROP CONSTRAINT "ticket_exists_only_when_confirmed";--> statement-breakpoint
ALTER TABLE "registrations" DROP CONSTRAINT "registrations_organization_id_event_id_ticket_type_id_ticket_types_organization_id_event_id_id_fk";--> statement-breakpoint
DROP INDEX "registrations_ticket_type_id_index";--> statement-breakpoint
-- Moved up by hand: the links below can only point at something unique.
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_organization_id_event_id_id_unique" UNIQUE("organization_id","event_id","id");--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_organization_id_event_id_registration_id_registrations_organization_id_event_id_id_fk" FOREIGN KEY ("organization_id","event_id","registration_id") REFERENCES "public"."registrations"("organization_id","event_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_organization_id_event_id_ticket_type_id_ticket_types_organization_id_event_id_id_fk" FOREIGN KEY ("organization_id","event_id","ticket_type_id") REFERENCES "public"."ticket_types"("organization_id","event_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tickets_registration_id_index" ON "tickets" USING btree ("registration_id");--> statement-breakpoint
CREATE INDEX "tickets_ticket_type_id_index" ON "tickets" USING btree ("ticket_type_id");--> statement-breakpoint
ALTER TABLE "registrations" ADD CONSTRAINT "registrations_organization_id_event_id_events_organization_id_id_fk" FOREIGN KEY ("organization_id","event_id") REFERENCES "public"."events"("organization_id","id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "one_unpaid_per_guest" ON "registrations" USING btree ("event_id","guest_id") WHERE status = 'pending';--> statement-breakpoint
-- Added by hand: carries the existing tickets over before their columns disappear.
INSERT INTO "tickets" ("organization_id", "event_id", "registration_id", "ticket_type_id", "position", "attendee_name", "price_paisa", "code", "created_at")
SELECT "organization_id", "event_id", "id", "ticket_type_id", 0, "attendee_name", "amount_paisa", "ticket_code", "created_at" FROM "registrations";--> statement-breakpoint
ALTER TABLE "registrations" DROP COLUMN "ticket_type_id";--> statement-breakpoint
ALTER TABLE "registrations" DROP COLUMN "attendee_name";--> statement-breakpoint
ALTER TABLE "registrations" DROP COLUMN "ticket_code";--> statement-breakpoint
CREATE POLICY "organization_reaches_own_rows" ON "tickets" AS PERMISSIVE FOR ALL TO "occasio_app" USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid) WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "platform_reaches_all_rows" ON "tickets" AS PERMISSIVE FOR ALL TO "occasio_platform" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "only_unpaid_tickets_can_be_deleted" ON "tickets" AS RESTRICTIVE FOR DELETE TO "occasio_app" USING (code is null);--> statement-breakpoint
-- Added by hand. Deleting is limited to unpaid tickets by the policy above.
GRANT SELECT, INSERT, UPDATE, DELETE ON "tickets" TO "occasio_app";

CREATE TABLE "platform_activity_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"admin_id" uuid NOT NULL,
	"action" text NOT NULL,
	"organization_id" uuid,
	"details" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "platform_activity_log" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "platform_admins" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"must_change_password" boolean DEFAULT true NOT NULL,
	"login_version" integer DEFAULT 1 NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_admins_email_unique" UNIQUE("email")
);
--> statement-breakpoint
ALTER TABLE "platform_admins" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "platform_activity_log" ADD CONSTRAINT "platform_activity_log_admin_id_platform_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."platform_admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "platform_activity_log" ADD CONSTRAINT "platform_activity_log_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "platform_activity_log_created_at_index" ON "platform_activity_log" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "staff_members_one_owner" ON "staff_members" USING btree ("organization_id") WHERE role = 'owner';--> statement-breakpoint
CREATE POLICY "platform_reaches_all_rows" ON "platform_activity_log" AS PERMISSIVE FOR ALL TO "occasio_platform" USING (true) WITH CHECK (true);--> statement-breakpoint
CREATE POLICY "platform_reaches_all_rows" ON "platform_admins" AS PERMISSIVE FOR ALL TO "occasio_platform" USING (true) WITH CHECK (true);--> statement-breakpoint
-- Nothing is granted to occasio_app, so the part that serves organizations cannot even
-- open these tables. Nobody may change or delete what the log says.
GRANT SELECT, INSERT, UPDATE ON "platform_admins" TO "occasio_platform";--> statement-breakpoint
GRANT SELECT, INSERT ON "platform_activity_log" TO "occasio_platform";--> statement-breakpoint
-- Just enough to count. Names, phone numbers, tickets and amounts stay out of reach.
GRANT SELECT ("id", "organization_id") ON "events" TO "occasio_platform";--> statement-breakpoint
GRANT SELECT ("id", "organization_id", "status") ON "registrations" TO "occasio_platform";

CREATE TABLE "guests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"organization_id" uuid NOT NULL,
	"phone" text NOT NULL,
	"email" text,
	"name" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "guests_organization_id_phone_unique" UNIQUE("organization_id","phone"),
	CONSTRAINT "guests_organization_id_email_unique" UNIQUE("organization_id","email")
);
--> statement-breakpoint
ALTER TABLE "guests" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "guests" ADD CONSTRAINT "guests_organization_id_organizations_id_fk" FOREIGN KEY ("organization_id") REFERENCES "public"."organizations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "organization_reaches_own_rows" ON "guests" AS PERMISSIVE FOR ALL TO "occasio_app" USING (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid) WITH CHECK (organization_id = nullif(current_setting('app.organization_id', true), '')::uuid);--> statement-breakpoint
CREATE POLICY "platform_reaches_all_rows" ON "guests" AS PERMISSIVE FOR ALL TO "occasio_platform" USING (true) WITH CHECK (true);--> statement-breakpoint
-- Added by hand. The master admin gets nothing: who attends an event is the
-- organization's business, not ours.
GRANT SELECT, INSERT, UPDATE ON "guests" TO "occasio_app";

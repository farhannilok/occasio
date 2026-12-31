ALTER TABLE "staff_members" ADD COLUMN "must_change_password" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "staff_members" ADD COLUMN "login_version" integer DEFAULT 1 NOT NULL;
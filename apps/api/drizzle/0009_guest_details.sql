ALTER TABLE "events" ADD COLUMN "requested_details" jsonb DEFAULT '{"photo":"hidden","nickname":"hidden","email":"hidden","profession":"hidden","institute":"hidden"}'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "guests" ADD COLUMN "nickname" text;--> statement-breakpoint
ALTER TABLE "guests" ADD COLUMN "contact_email" text;--> statement-breakpoint
ALTER TABLE "guests" ADD COLUMN "designation" text;--> statement-breakpoint
ALTER TABLE "guests" ADD COLUMN "workplace" text;--> statement-breakpoint
ALTER TABLE "guests" ADD COLUMN "institute" text;--> statement-breakpoint
ALTER TABLE "guests" ADD COLUMN "photo_image_id" uuid;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "is_for_guest" boolean DEFAULT false NOT NULL;--> statement-breakpoint
-- Added by hand: the first ticket a guest took for each event was their own.
UPDATE "tickets" SET "is_for_guest" = true WHERE "position" = 0 AND "registration_id" IN (
	SELECT DISTINCT ON ("event_id", "guest_id") "id" FROM "registrations" ORDER BY "event_id", "guest_id", "created_at"
);

ALTER TABLE "organizations" ADD COLUMN "short_name_bn" text;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "short_name_en" text;--> statement-breakpoint
ALTER TABLE "organizations" ADD COLUMN "logo_image_id" uuid;--> statement-breakpoint
-- Changed by hand: organizations that already exist start with their full name, and only
-- then does the short name become required.
UPDATE "organizations" SET "short_name_bn" = left("name_bn", 24), "short_name_en" = left("name_en", 24);--> statement-breakpoint
ALTER TABLE "organizations" ALTER COLUMN "short_name_bn" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "organizations" ALTER COLUMN "short_name_en" SET NOT NULL;--> statement-breakpoint
GRANT UPDATE ("short_name_bn", "short_name_en", "logo_image_id") ON "organizations" TO "occasio_app";

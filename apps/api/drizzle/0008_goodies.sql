CREATE TYPE "public"."clothing_size" AS ENUM('4-6', '7-9', '10-12', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL');--> statement-breakpoint
ALTER TABLE "ticket_types" ADD COLUMN "goodies" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "goodies" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "size" "clothing_size";
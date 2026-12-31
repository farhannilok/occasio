ALTER TABLE "tickets" ADD COLUMN "entered_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "entered_by" uuid;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "entry_attempt_id" uuid;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "goodies_given_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "goodies_given_by" uuid;--> statement-breakpoint
ALTER TABLE "tickets" ADD COLUMN "goodies_attempt_id" uuid;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_entered_by_staff_members_id_fk" FOREIGN KEY ("entered_by") REFERENCES "public"."staff_members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "tickets_goodies_given_by_staff_members_id_fk" FOREIGN KEY ("goodies_given_by") REFERENCES "public"."staff_members"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tickets" ADD CONSTRAINT "only_paid_tickets_are_used" CHECK (code is not null or (entered_at is null and goodies_given_at is null));
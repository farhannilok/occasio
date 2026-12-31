CREATE POLICY "platform_changes_only_owners" ON "staff_members" AS RESTRICTIVE FOR UPDATE TO "occasio_platform" USING (role = 'owner') WITH CHECK (role = 'owner');--> statement-breakpoint
-- The password hash can be replaced but still never read. The role is left out, so an
-- owner cannot be made here.
GRANT SELECT ("must_change_password", "login_version") ON "staff_members" TO "occasio_platform";--> statement-breakpoint
GRANT UPDATE ("name", "phone", "email", "password_hash", "must_change_password", "login_version") ON "staff_members" TO "occasio_platform";--> statement-breakpoint
GRANT SELECT ("confirmed_at") ON "registrations" TO "occasio_platform";

-- Row-level security decides WHICH rows an account reaches. These grants decide WHAT
-- it may do with them. Anything not listed here is refused.

-- Organizations edit their own details, but never their address or their status:
-- a suspended organization must not be able to make itself active again.
GRANT SELECT ON "organizations" TO "occasio_app";--> statement-breakpoint
GRANT UPDATE ("name_bn", "name_en", "contact_phone", "contact_email") ON "organizations" TO "occasio_app";--> statement-breakpoint

-- Staff are switched off rather than deleted, so past actions keep their author.
GRANT SELECT, INSERT, UPDATE ON "staff_members" TO "occasio_app";--> statement-breakpoint

GRANT SELECT, INSERT, UPDATE ON "organizations" TO "occasio_platform";--> statement-breakpoint

-- The platform creates the first staff member of each organization. It can see who the
-- staff are, but has no reason to read their password hashes.
GRANT INSERT ON "staff_members" TO "occasio_platform";--> statement-breakpoint
GRANT SELECT ("id", "organization_id", "name", "phone", "email", "role", "is_active", "created_at") ON "staff_members" TO "occasio_platform";

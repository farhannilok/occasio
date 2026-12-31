-- A request arrives knowing only its web address, before we know which organization it
-- belongs to, and until then row-level security shows nothing. This function is the one
-- narrow exception: give it a slug and it returns an id, or nothing. It runs with the
-- owner's access (SECURITY DEFINER), so it must never return more than that.
CREATE FUNCTION "find_active_organization_id"("wanted_slug" text) RETURNS uuid
LANGUAGE sql STABLE SECURITY DEFINER
-- Without this, a caller could place a fake "organizations" table in front of ours.
SET search_path = ''
AS $$
  SELECT "id" FROM "public"."organizations" WHERE "slug" = "wanted_slug" AND "status" = 'active'
$$;--> statement-breakpoint
REVOKE ALL ON FUNCTION "find_active_organization_id"(text) FROM PUBLIC;--> statement-breakpoint
GRANT EXECUTE ON FUNCTION "find_active_organization_id"(text) TO "occasio_app";

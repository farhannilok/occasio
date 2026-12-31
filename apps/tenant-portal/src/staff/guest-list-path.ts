import { type GuestListQuery, guestListQuerySchema } from "@occasio/contracts";

export const GUEST_LIST_PATH = "/admin/guests";

const DEFAULTS = guestListQuerySchema.parse({});

/** Leaves out whatever is not chosen, so web addresses stay short. */
export function toSearchParams(query: GuestListQuery): URLSearchParams {
  const { search, eventId, status, sort, direction, page } = query;
  return new URLSearchParams({
    ...(search && { search }),
    ...(eventId && { eventId }),
    ...(status && { status }),
    ...(sort !== DEFAULTS.sort && { sort }),
    ...(direction !== DEFAULTS.direction && { direction }),
    ...(page > 1 && { page: String(page) }),
  });
}

export function guestListPathFor(query: GuestListQuery): string {
  const params = toSearchParams(query);
  return params.size > 0 ? `${GUEST_LIST_PATH}?${params}` : GUEST_LIST_PATH;
}

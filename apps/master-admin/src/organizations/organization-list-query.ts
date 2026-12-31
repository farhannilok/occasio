import type { ListedOrganization } from "@occasio/contracts";
import type { Locale } from "@occasio/i18n";
import { chooseText } from "@occasio/web";
import { z } from "zod";

export const ORGANIZATIONS_PATH = "/organizations";

const organizationSortSchema = z.enum(["name", "events", "registrations", "created", "status"]);
export type OrganizationSort = z.infer<typeof organizationSortSchema>;

/** A web address that was changed by hand shows the normal order, the newest first. */
export const organizationListQuerySchema = z.object({
  sort: organizationSortSchema.catch("created"),
  direction: z.enum(["asc", "desc"]).catch("desc"),
});
export type OrganizationListQuery = z.infer<typeof organizationListQuerySchema>;

export function sortOrganizations(
  organizations: ListedOrganization[],
  { sort, direction }: OrganizationListQuery,
  locale: Locale,
): ListedOrganization[] {
  const nameOf = (one: ListedOrganization) => chooseText(locale, one.nameBn, one.nameEn);
  const compare: Record<
    OrganizationSort,
    (a: ListedOrganization, b: ListedOrganization) => number
  > = {
    name: (a, b) => nameOf(a).localeCompare(nameOf(b), locale),
    events: (a, b) => a.eventCount - b.eventCount,
    registrations: (a, b) => a.registrationCount - b.registrationCount,
    created: (a, b) => a.createdAt.localeCompare(b.createdAt),
    status: (a, b) => a.status.localeCompare(b.status),
  };
  const sorted = organizations.toSorted(compare[sort]);
  return direction === "asc" ? sorted : sorted.toReversed();
}

import { type StaffMember, staffRoleSchema } from "@occasio/contracts";
import { z } from "zod";

export const MEMBERS_PATH = "/admin/staff";

export type MemberStatus = "active" | "waiting" | "locked" | "off";
/** What needs attention comes first. */
const STATUS_ORDER: MemberStatus[] = ["locked", "waiting", "active", "off"];

export function readMemberStatus(member: StaffMember): MemberStatus {
  if (!member.isActive) return "off";
  if (member.isLoginLocked) return "locked";
  return member.mustChangePassword ? "waiting" : "active";
}

const memberSortSchema = z.enum(["name", "role", "status"]);
export type MemberSort = z.infer<typeof memberSortSchema>;

/** A web address that was changed by hand shows the normal order. */
export const memberListQuerySchema = z.object({
  sort: memberSortSchema.catch("role"),
  direction: z.enum(["asc", "desc"]).catch("asc"),
});
export type MemberListQuery = z.infer<typeof memberListQuerySchema>;

/** An organization has a handful of staff, so the page sorts them itself. */
export function sortMembers(
  members: StaffMember[],
  { sort, direction }: MemberListQuery,
): StaffMember[] {
  const rank = (member: StaffMember) =>
    sort === "role"
      ? staffRoleSchema.options.indexOf(member.role)
      : STATUS_ORDER.indexOf(readMemberStatus(member));
  // They arrive sorted by name, and equal ones keep that order.
  const sorted = sort === "name" ? members : members.toSorted((a, b) => rank(a) - rank(b));
  return direction === "asc" ? sorted : sorted.toReversed();
}

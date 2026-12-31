import type { StaffMember } from "@occasio/contracts";
import { getMessages, type Locale } from "@occasio/i18n";
import { type MemberStatus, readMemberStatus } from "./member-list-query";

const COLOURS: Record<MemberStatus, string> = {
  active: "bg-primary text-primary-foreground",
  waiting: "bg-highlight text-highlight-foreground",
  locked: "bg-destructive/10 text-destructive",
  off: "bg-muted text-muted-foreground",
};

export function MemberBadge({ member, locale }: { member: StaffMember; locale: Locale }) {
  const status = readMemberStatus(member);
  return (
    <span
      className={`rounded-full px-3 py-1 text-xs font-medium whitespace-nowrap ${COLOURS[status]}`}
    >
      {getMessages(locale).members[status]}
    </span>
  );
}

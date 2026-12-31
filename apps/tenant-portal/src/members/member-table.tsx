import type { StaffMember } from "@occasio/contracts";
import { formatNumber, getMessages, type Locale, toLocaleDigits } from "@occasio/i18n";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@occasio/ui";
import Link from "next/link";
import { SortableHead } from "@/components/sortable-head";
import { MemberBadge } from "./member-badge";
import { MEMBERS_PATH, type MemberListQuery, type MemberSort } from "./member-list-query";

interface MemberTableProps {
  members: StaffMember[];
  query: MemberListQuery;
  /** The logged-in person, who is marked in the list. */
  ownId: string;
  locale: Locale;
}

/** Never empty, because whoever looks at it is on it. */
export function MemberTable({ members, query, ownId, locale }: MemberTableProps) {
  const messages = getMessages(locale);
  const texts = messages.members;

  const describeSort = (sort: MemberSort) => {
    const isChosen = query.sort === sort;
    const next = isChosen && query.direction === "asc" ? "desc" : "asc";
    return {
      direction: isChosen ? query.direction : undefined,
      href: `${MEMBERS_PATH}?sort=${sort}&direction=${next}`,
    };
  };

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-0 text-right">{messages.guestList.number}</TableHead>
            <SortableHead label={texts.name} {...describeSort("name")} />
            <TableHead className="hidden md:table-cell">{texts.phone}</TableHead>
            <SortableHead
              label={texts.role}
              {...describeSort("role")}
              className="hidden sm:table-cell"
            />
            <SortableHead label={texts.status} {...describeSort("status")} className="text-right" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {members.map((member, index) => (
            // The link is stretched over the row, so the whole row can be pressed.
            <TableRow key={member.id} className="relative">
              <TableCell className="text-right text-muted-foreground">
                {formatNumber(index + 1, locale)}
              </TableCell>
              <TableCell className="whitespace-normal">
                <Link
                  href={`${MEMBERS_PATH}/${member.id}`}
                  className="font-medium wrap-anywhere after:absolute after:inset-0"
                >
                  {member.name}
                </Link>
                {member.id === ownId && (
                  <span className="ml-2 rounded-full border px-2 py-0.5 text-xs text-muted-foreground">
                    {texts.you}
                  </span>
                )}
                <span className="block text-muted-foreground sm:hidden">
                  {messages.roles[member.role]}
                </span>
              </TableCell>
              <TableCell className="hidden md:table-cell">
                {toLocaleDigits(member.phone, locale)}
              </TableCell>
              <TableCell className="hidden sm:table-cell">{messages.roles[member.role]}</TableCell>
              <TableCell className="text-right">
                <MemberBadge member={member} locale={locale} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

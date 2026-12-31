import type { ListedOrganization } from "@occasio/contracts";
import { formatNumber, formatShortDate, getMessages, type Locale } from "@occasio/i18n";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@occasio/ui";
import { chooseText, SortableHead } from "@occasio/web";
import { Inbox } from "lucide-react";
import Link from "next/link";
import {
  ORGANIZATIONS_PATH,
  type OrganizationListQuery,
  type OrganizationSort,
} from "./organization-list-query";
import { SiteLink } from "./site-link";
import { StatusBadge } from "./status-badge";

const COLUMN_COUNT = 7;

interface OrganizationTableProps {
  organizations: ListedOrganization[];
  query: OrganizationListQuery;
  /** Such as "occasio.io", to link to each organization's own site. */
  siteDomain: string;
  locale: Locale;
}

export function OrganizationTable({
  organizations,
  query,
  siteDomain,
  locale,
}: OrganizationTableProps) {
  const messages = getMessages(locale);
  const texts = messages.platform;

  const describeSort = (sort: OrganizationSort) => {
    const isChosen = query.sort === sort;
    const next = isChosen && query.direction === "asc" ? "desc" : "asc";
    return {
      direction: isChosen ? query.direction : undefined,
      href: `${ORGANIZATIONS_PATH}?sort=${sort}&direction=${next}`,
    };
  };

  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-0 text-right">{messages.guestList.number}</TableHead>
            <SortableHead label={texts.organization} {...describeSort("name")} />
            <TableHead className="hidden lg:table-cell">{messages.roles.owner}</TableHead>
            <SortableHead
              label={texts.events}
              {...describeSort("events")}
              className="hidden text-right md:table-cell"
            />
            <SortableHead
              label={texts.registrations}
              {...describeSort("registrations")}
              className="hidden text-right md:table-cell"
            />
            <SortableHead
              label={texts.createdOn}
              {...describeSort("created")}
              className="hidden sm:table-cell"
            />
            <SortableHead label={texts.status} {...describeSort("status")} className="text-right" />
          </TableRow>
        </TableHeader>
        <TableBody>
          {organizations.length === 0 && (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={COLUMN_COUNT} className="py-16 text-center text-muted-foreground">
                <Inbox aria-hidden="true" className="mx-auto mb-3 size-10 stroke-1" />
                {texts.empty}
              </TableCell>
            </TableRow>
          )}
          {organizations.map((organization, index) => (
            // The link is stretched over the row, so the whole row can be pressed.
            <TableRow key={organization.id} className="relative">
              <TableCell className="text-right text-muted-foreground">
                {formatNumber(index + 1, locale)}
              </TableCell>
              <TableCell className="whitespace-normal">
                <Link
                  href={`${ORGANIZATIONS_PATH}/${organization.id}`}
                  className="block font-medium wrap-anywhere after:absolute after:inset-0"
                >
                  {chooseText(locale, organization.nameBn, organization.nameEn)}
                </Link>
                <SiteLink
                  address={`${organization.slug}.${siteDomain}`}
                  className="relative z-10 text-muted-foreground hover:text-foreground"
                />
              </TableCell>
              <TableCell className="hidden lg:table-cell">{organization.ownerName}</TableCell>
              <TableCell className="hidden text-right md:table-cell">
                {formatNumber(organization.eventCount, locale)}
              </TableCell>
              <TableCell className="hidden text-right md:table-cell">
                {formatNumber(organization.registrationCount, locale)}
              </TableCell>
              <TableCell className="hidden sm:table-cell">
                {formatShortDate(new Date(organization.createdAt), locale)}
              </TableCell>
              <TableCell className="text-right">
                <StatusBadge status={organization.status} locale={locale} />
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}

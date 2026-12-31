import {
  GUEST_LIST_PAGE_SIZE,
  type GuestListEntry,
  type GuestListQuery,
  type GuestListSort,
} from "@occasio/contracts";
import {
  formatNumber,
  formatShortDate,
  formatTaka,
  getMessages,
  type Locale,
  toLocaleDigits,
} from "@occasio/i18n";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@occasio/ui";
import { Inbox } from "lucide-react";
import Link from "next/link";
import { SortableHead } from "@/components/sortable-head";
import { chooseText } from "@/locale/choose-text";
import { GUEST_LIST_PATH, guestListPathFor } from "./guest-list-path";
import { PaymentBadge } from "./payment-badge";

const COLUMN_COUNT = 8;

interface GuestTableProps {
  entries: GuestListEntry[];
  query: GuestListQuery;
  /** Said inside the table when there are no entries. */
  emptyText: string;
  showsAmounts: boolean;
  locale: Locale;
}

/** Phones show the most important columns. The rest is one tap away. */
export function GuestTable({ entries, query, emptyText, showsAmounts, locale }: GuestTableProps) {
  const messages = getMessages(locale);
  const texts = messages.guestList;
  // Counts on from the page before.
  const firstNumber = (query.page - 1) * GUEST_LIST_PAGE_SIZE + 1;
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead className="w-0 text-right">{texts.number}</TableHead>
            <SortableHead {...describeSort(query, "name")} label={texts.guest} />
            <TableHead className="hidden sm:table-cell">{texts.phone}</TableHead>
            <TableHead className="hidden xl:table-cell">{texts.event}</TableHead>
            <SortableHead
              {...describeSort(query, "tickets")}
              label={texts.tickets}
              className="hidden text-right lg:table-cell"
            />
            {showsAmounts && (
              <SortableHead
                {...describeSort(query, "amount")}
                label={texts.amount}
                className="hidden text-right lg:table-cell"
              />
            )}
            <SortableHead
              {...describeSort(query, "registeredOn")}
              label={texts.registeredOn}
              className="hidden xl:table-cell"
            />
            <SortableHead
              {...describeSort(query, "status")}
              label={texts.status}
              className="text-right"
            />
          </TableRow>
        </TableHeader>
        <TableBody>
          {entries.length === 0 && (
            <TableRow className="hover:bg-transparent">
              <TableCell colSpan={COLUMN_COUNT} className="py-16 text-center text-muted-foreground">
                <Inbox aria-hidden="true" className="mx-auto mb-3 size-10 stroke-1" />
                {emptyText}
              </TableCell>
            </TableRow>
          )}
          {entries.map((entry, index) => {
            const phone = toLocaleDigits(entry.phone, locale);
            const eventTitle = chooseText(locale, entry.event.titleBn, entry.event.titleEn);
            return (
              // The link is stretched over the row, so the whole row can be pressed.
              <TableRow key={entry.id} className="relative">
                <TableCell className="text-right text-muted-foreground">
                  {formatNumber(firstNumber + index, locale)}
                </TableCell>
                <TableCell>
                  <Link
                    href={`${GUEST_LIST_PATH}/${entry.id}`}
                    className="font-medium after:absolute after:inset-0"
                  >
                    {entry.guestName ?? phone}
                  </Link>
                  <span className="block text-muted-foreground sm:hidden">{phone}</span>
                  <span className="block text-muted-foreground xl:hidden">{eventTitle}</span>
                </TableCell>
                <TableCell className="hidden sm:table-cell">{phone}</TableCell>
                <TableCell className="hidden xl:table-cell">{eventTitle}</TableCell>
                <TableCell className="hidden text-right lg:table-cell">
                  {formatNumber(entry.ticketCount, locale)}
                </TableCell>
                {entry.amountPaisa !== null && (
                  <TableCell className="hidden text-right lg:table-cell">
                    {entry.amountPaisa === 0
                      ? messages.event.free
                      : formatTaka(entry.amountPaisa, locale)}
                  </TableCell>
                )}
                <TableCell className="hidden xl:table-cell">
                  {formatShortDate(new Date(entry.createdAt), locale)}
                </TableCell>
                <TableCell className="text-right">
                  <PaymentBadge status={entry.status} locale={locale} />
                </TableCell>
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </div>
  );
}

/** Pressing the chosen column again turns the order around. */
function describeSort(query: GuestListQuery, sort: GuestListSort) {
  const isChosen = query.sort === sort;
  // Names start at the first letter. Numbers and dates start at the largest.
  const firstDirection = sort === "name" ? "asc" : "desc";
  const oppositeDirection = query.direction === "asc" ? "desc" : "asc";
  const direction = isChosen ? oppositeDirection : firstDirection;
  return {
    direction: isChosen ? query.direction : undefined,
    href: guestListPathFor({ ...query, sort, direction, page: 1 }),
  };
}

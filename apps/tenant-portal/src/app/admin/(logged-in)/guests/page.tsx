import { type GuestListQuery, guestListQuerySchema } from "@occasio/contracts";
import { fillMessage, formatNumber, getMessages } from "@occasio/i18n";
import { Button } from "@occasio/ui";
import Link from "next/link";
import { redirect } from "next/navigation";
import { readGuestList, readStaffEvents, requireStaff } from "@/api/staff";
import { readLocale } from "@/locale/read-locale";
import { EventFilter } from "@/staff/event-filter";
import { GUEST_LIST_PATH, guestListPathFor } from "@/staff/guest-list-path";
import { GuestSearch } from "@/staff/guest-search";
import { GuestTable } from "@/staff/guest-table";

const FILTERS = [undefined, "confirmed", "pending"] as const;

export default async function GuestListPage({ searchParams }: PageProps<"/admin/guests">) {
  const staff = await requireStaff();
  if (!staff.permissions.includes("registrations.view")) redirect("/admin");

  const input = guestListQuerySchema.safeParse(await searchParams);
  // Someone changed the web address by hand.
  if (!input.success) redirect(GUEST_LIST_PATH);
  const query = input.data;
  const { entries, total, pageCount } = await readGuestList(query);
  const events = await readStaffEvents();
  const locale = await readLocale();
  const texts = getMessages(locale).guestList;

  const linkTo = (changed: Partial<GuestListQuery>) => guestListPathFor({ ...query, ...changed });
  // Past the end, such as after a search was made smaller by hand.
  if (query.page > Math.max(pageCount, 1)) redirect(linkTo({ page: 1 }));

  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="grid gap-1">
        <h1 className="text-2xl font-semibold">{texts.title}</h1>
        <p className="text-muted-foreground">
          {fillMessage(texts.total, { count: formatNumber(total, locale) })}
        </p>
      </header>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex w-full flex-wrap items-end gap-4 sm:w-auto">
          {/* A new key empties the box when another search is opened. */}
          <GuestSearch key={query.search} query={query} />
          <EventFilter events={events} query={query} />
        </div>
        <nav aria-label={texts.status} className="flex gap-1">
          {FILTERS.map((status) => {
            const isChosen = query.status === status;
            return (
              <Button
                key={status ?? "all"}
                asChild
                size="sm"
                variant={isChosen ? "secondary" : "ghost"}
              >
                <Link href={linkTo({ status, page: 1 })} aria-current={isChosen || undefined}>
                  {texts[status ?? "all"]}
                </Link>
              </Button>
            );
          })}
        </nav>
      </div>

      <GuestTable
        entries={entries}
        query={query}
        emptyText={query.search || query.eventId || query.status ? texts.nothingFound : texts.empty}
        showsAmounts={staff.permissions.includes("payments.view")}
        locale={locale}
      />

      {pageCount > 1 && (
        <nav aria-label={texts.pages} className="flex items-center justify-between gap-3 text-sm">
          <PageButton
            href={query.page > 1 ? linkTo({ page: query.page - 1 }) : undefined}
            label={texts.previous}
          />
          <span className="text-muted-foreground">
            {fillMessage(texts.page, {
              page: formatNumber(query.page, locale),
              pageCount: formatNumber(pageCount, locale),
            })}
          </span>
          <PageButton
            href={query.page < pageCount ? linkTo({ page: query.page + 1 }) : undefined}
            label={texts.next}
          />
        </nav>
      )}
    </div>
  );
}

/** Switched off when there is no page in that direction. */
function PageButton({ href, label }: { href?: string; label: string }) {
  if (!href) {
    return (
      <Button variant="outline" size="sm" disabled>
        {label}
      </Button>
    );
  }
  return (
    <Button asChild variant="outline" size="sm">
      <Link href={href}>{label}</Link>
    </Button>
  );
}

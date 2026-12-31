import { formatDate, getMessages } from "@occasio/i18n";
import { Button } from "@occasio/ui";
import { ChevronRight, Plus } from "lucide-react";
import { cookies } from "next/headers";
import Link from "next/link";
import { readStaffEvents, requireStaff } from "@/api/staff";
import { EventBadge } from "@/event/event-badge";
import { EventCard } from "@/event/event-card";
import { chooseText } from "@/locale/choose-text";
import { readLocale } from "@/locale/read-locale";
import { EventOverview } from "@/staff/event-overview";
import { EVENT_VIEW_COOKIE_NAME, eventViewSchema } from "@/staff/event-view";

export default async function StaffEventsPage() {
  const staff = await requireStaff();
  const events = await readStaffEvents();
  const locale = await readLocale();
  const messages = getMessages(locale);

  const viewAtFirst = eventViewSchema.parse((await cookies()).get(EVENT_VIEW_COOKIE_NAME)?.value);

  const newEventButton = staff.permissions.includes("events.manage") && (
    <Button asChild>
      <Link href="/admin/events/new">
        <Plus aria-hidden="true" />
        {messages.staff.newEvent}
      </Link>
    </Button>
  );

  if (events.length === 0) {
    return (
      <div className="grid gap-6">
        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-semibold">{messages.home.events}</h1>
          {newEventButton}
        </div>
        <p className="rounded-2xl border border-dashed border-input p-12 text-center text-muted-foreground">
          {messages.home.noEvents}
        </p>
      </div>
    );
  }

  return (
    <EventOverview
      viewAtFirst={viewAtFirst}
      title={messages.home.events}
      action={newEventButton}
      list={
        <ul className="grid gap-3">
          {events.map((event) => (
            <li key={event.id}>
              <Link
                href={`/admin/events/${event.id}`}
                className="flex items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-accent"
              >
                <span className="mr-auto min-w-0">
                  <span className="block font-medium">
                    {chooseText(locale, event.titleBn, event.titleEn)}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {formatDate(new Date(event.startsAt), locale)}
                  </span>
                </span>
                <EventBadge event={event} locale={locale} />
                <ChevronRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground"
                />
              </Link>
            </li>
          ))}
        </ul>
      }
      grid={
        <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {events.map((event) => (
            <li key={event.id} className="grid">
              <EventCard
                event={event}
                href={`/admin/events/${event.id}`}
                headingLevel="h2"
                locale={locale}
              />
            </li>
          ))}
        </ul>
      }
    />
  );
}

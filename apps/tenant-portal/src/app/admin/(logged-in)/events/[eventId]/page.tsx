import { formatDate, formatTime } from "@occasio/i18n";
import { notFound } from "next/navigation";
import { readStaffEvent, requireStaff } from "@/api/staff";
import { EventBadge } from "@/event/event-badge";
import { chooseText } from "@/locale/choose-text";
import { readLocale } from "@/locale/read-locale";
import { BackToEvents } from "@/staff/back-to-events";
import { DeadlinePanel } from "@/staff/deadline-panel";
import { EventForm } from "@/staff/event-form";
import { EventImagesPanel } from "@/staff/event-images-panel";
import { PublishPanel } from "@/staff/publish-panel";
import { RequestedDetailsPanel } from "@/staff/requested-details-panel";
import { TicketTypesPanel } from "@/staff/ticket-types-panel";

/** Each person sees only the panels they may use. The API checks the same permissions. */
export default async function ManageEventPage({ params }: PageProps<"/admin/events/[eventId]">) {
  const staff = await requireStaff();
  const event = await readStaffEvent((await params).eventId);
  if (!event) notFound();

  const locale = await readLocale();
  const startsAt = new Date(event.startsAt);
  const canManageEvent = staff.permissions.includes("events.manage");
  const canManageDeadline = staff.permissions.includes("countdown.manage");

  return (
    <div className="grid grid-cols-1 gap-6">
      <BackToEvents locale={locale} />
      <header className="grid gap-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold">
            {chooseText(locale, event.titleBn, event.titleEn)}
          </h1>
          <EventBadge event={event} locale={locale} />
        </div>
        <p className="text-muted-foreground">
          {formatDate(startsAt, locale)}, {formatTime(startsAt, locale)}
        </p>
      </header>
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[22rem_minmax(0,1fr)]">
        <div className="grid grid-cols-1 gap-6">
          {canManageEvent && <PublishPanel event={event} />}
          {canManageDeadline && <DeadlinePanel event={event} />}
          {canManageEvent && <RequestedDetailsPanel event={event} />}
        </div>
        {canManageEvent && (
          <div className="grid grid-cols-1 gap-6">
            <TicketTypesPanel event={event} locale={locale} />
            <EventImagesPanel event={event} locale={locale} />
            <EventForm event={event} />
          </div>
        )}
      </div>
    </div>
  );
}

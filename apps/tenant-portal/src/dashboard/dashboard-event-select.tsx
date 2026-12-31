"use client";

import type { Event } from "@occasio/contracts";
import { EventSelect } from "@/staff/event-select";

export function DashboardEventSelect({ events, eventId }: { events: Event[]; eventId: string }) {
  return (
    <EventSelect
      events={events}
      eventId={eventId}
      pathFor={(chosenId) => `/admin?eventId=${chosenId}`}
    />
  );
}

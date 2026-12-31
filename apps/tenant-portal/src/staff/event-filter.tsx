"use client";

import type { Event, GuestListQuery } from "@occasio/contracts";
import { EventSelect } from "./event-select";
import { guestListPathFor } from "./guest-list-path";

export function EventFilter({ events, query }: { events: Event[]; query: GuestListQuery }) {
  return (
    <EventSelect
      events={events}
      eventId={query.eventId}
      hasAllEvents
      pathFor={(eventId) => guestListPathFor({ ...query, eventId, page: 1 })}
    />
  );
}

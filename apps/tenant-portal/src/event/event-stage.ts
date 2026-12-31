import type { Event } from "@occasio/contracts";

export type EventStage = "registrationOpen" | "registrationClosed" | "ended";

/** Where an event stands at a moment of the server's clock. */
export function readEventStage(event: Event, now: Date): EventStage {
  if (now >= new Date(event.endsAt)) return "ended";
  return now < new Date(event.registrationClosesAt) ? "registrationOpen" : "registrationClosed";
}

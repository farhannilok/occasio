import type { Event } from "@occasio/contracts";

/**
 * The event that was asked for. Otherwise the one that needs attention now: the next one
 * that is published and not over yet, or else the latest.
 */
export function chooseEvent(events: Event[], eventId: unknown, now: Date): Event | undefined {
  const asked = events.find(({ id }) => id === eventId);
  if (asked) return asked;
  const byStart = events.toSorted(
    (first, second) => Date.parse(first.startsAt) - Date.parse(second.startsAt),
  );
  const next = byStart.find(
    ({ status, endsAt }) => status === "published" && Date.parse(endsAt) > now.getTime(),
  );
  return next ?? byStart.at(-1);
}

import type { Event } from "@occasio/contracts";
import { getMessages, type Locale } from "@occasio/i18n";
import { readEventStage } from "./event-stage";

const COLOURS = {
  draft: "bg-muted text-muted-foreground",
  registrationOpen: "bg-highlight text-highlight-foreground",
  registrationClosed: "bg-secondary text-secondary-foreground",
  ended: "bg-muted text-muted-foreground",
};

export function EventBadge({ event, locale }: { event: Event; locale: Locale }) {
  const stage = event.status === "draft" ? "draft" : readEventStage(event, new Date());
  return (
    <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${COLOURS[stage]}`}>
      {getMessages(locale).event[stage]}
    </span>
  );
}

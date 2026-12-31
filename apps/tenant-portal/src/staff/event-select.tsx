"use client";

import type { Event } from "@occasio/contracts";
import {
  Field,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
} from "@occasio/ui";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { chooseText } from "@/locale/choose-text";
import { useLocale } from "@/locale/locale-provider";

/** The select cannot hold an empty value, so "all" stands for no event in particular. */
const ALL_EVENTS = "all";

interface EventSelectProps {
  events: Event[];
  eventId: string | undefined;
  /** Leave out when one event must always be chosen. */
  hasAllEvents?: boolean;
  /** The page to open for the chosen event. */
  pathFor: (eventId: string | undefined) => string;
}

export function EventSelect({ events, eventId, hasAllEvents, pathFor }: EventSelectProps) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const [isLoading, startLoading] = useTransition();

  const choose = (value: string) =>
    startLoading(() => router.push(pathFor(value === ALL_EVENTS ? undefined : value)));

  return (
    <div className="w-full sm:w-56">
      <Field label={messages.guestList.event}>
        {(control) => (
          <Select value={eventId ?? ALL_EVENTS} onValueChange={choose} disabled={isLoading}>
            <SelectTrigger {...control} className="w-full [&>span]:truncate">
              <SelectValue />
              {isLoading && <Spinner />}
            </SelectTrigger>
            <SelectContent>
              {hasAllEvents && (
                <SelectItem value={ALL_EVENTS}>{messages.staff.allEvents}</SelectItem>
              )}
              {events.map((event) => (
                <SelectItem key={event.id} value={event.id}>
                  {chooseText(locale, event.titleBn, event.titleEn)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </Field>
    </div>
  );
}

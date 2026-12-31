"use client";

import type { Event, GuestListQuery } from "@occasio/contracts";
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
import { guestListPathFor } from "./guest-list-path";

/** The select cannot hold an empty value, so "all" stands for no event in particular. */
const ALL_EVENTS = "all";

export function EventFilter({ events, query }: { events: Event[]; query: GuestListQuery }) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const [isLoading, startLoading] = useTransition();

  function choose(value: string) {
    const eventId = value === ALL_EVENTS ? undefined : value;
    startLoading(() => router.push(guestListPathFor({ ...query, eventId, page: 1 })));
  }

  return (
    <div className="w-full sm:w-56">
      <Field label={messages.guestList.event}>
        {(control) => (
          <Select value={query.eventId ?? ALL_EVENTS} onValueChange={choose} disabled={isLoading}>
            <SelectTrigger {...control} className="w-full [&>span]:truncate">
              <SelectValue />
              {isLoading && <Spinner />}
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_EVENTS}>{messages.staff.allEvents}</SelectItem>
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

"use client";

import {
  createEventSchema,
  type EventDetails,
  type EventWithTickets,
  eventDetailsSchema,
  eventSchema,
} from "@occasio/contracts";
import { fromDateTimeInput, toDateTimeInput } from "@occasio/i18n";
import { Button, Card, TextAreaField, TextField } from "@occasio/ui";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { DateTimeField } from "@/components/date-time-field";
import { findInvalidFields } from "@/form/find-invalid-fields";
import { SaveResult } from "@/form/save-result";
import { useSave } from "@/form/use-save";
import { useLocale } from "@/locale/locale-provider";

const REQUIRED_FIELDS = new Set<keyof EventDetails>([
  "titleBn",
  "titleEn",
  "startsAt",
  "endsAt",
  "slug",
]);

/** Creates a new event, or edits the one it is given. */
export function EventForm({ event }: { event?: EventWithTickets }) {
  const router = useRouter();
  const { messages } = useLocale();
  const texts = messages.staff;
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const { save, isSaving, isSaved, errorMessage } = useSave();

  function submit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    const form = new FormData(submitEvent.currentTarget);
    const readMoment = (name: string) => fromDateTimeInput(String(form.get(name)));
    const input = {
      ...Object.fromEntries(form),
      startsAt: readMoment("startsAt"),
      endsAt: readMoment("endsAt"),
      // An existing event has its own panel for the deadline.
      registrationClosesAt: event?.registrationClosesAt ?? readMoment("registrationClosesAt"),
    };

    const parsed = createEventSchema.safeParse(input);
    const problems = findInvalidFields(parsed);
    if (parsed.success) {
      const { startsAt, endsAt, registrationClosesAt } = parsed.data;
      if (Date.parse(endsAt) <= Date.parse(startsAt)) problems.push("endsAt");
      if (Date.parse(registrationClosesAt) > Date.parse(endsAt)) {
        problems.push(event ? "endsAt" : "registrationClosesAt");
      }
    }
    setInvalidFields(problems);
    if (!parsed.success || problems.length > 0) return;

    if (event) {
      save("PUT", `/staff/events/${event.id}`, eventDetailsSchema.parse(parsed.data));
    } else {
      save("POST", "/staff/events", parsed.data, (created) =>
        router.push(`/admin/events/${eventSchema.parse(created).id}`),
      );
    }
  }

  const describe = (name: keyof EventDetails, label: string, error = texts.fieldInvalid) => ({
    name,
    label,
    defaultValue: event?.[name],
    required: REQUIRED_FIELDS.has(name),
    error: invalidFields.includes(name) ? error : undefined,
  });
  const describeMoment = (name: "startsAt" | "endsAt", label: string, error?: string) => ({
    ...describe(name, label, error),
    defaultValue: event && toDateTimeInput(new Date(event[name])),
  });

  return (
    <Card>
      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5">
        <h2 className="text-lg font-semibold">{texts.details}</h2>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField {...describe("titleBn", texts.titleBn)} />
          <TextField {...describe("titleEn", texts.titleEn)} />
          <TextField {...describe("taglineBn", texts.taglineBn)} />
          <TextField {...describe("taglineEn", texts.taglineEn)} />
          <TextAreaField {...describe("descriptionBn", texts.descriptionBn)} />
          <TextAreaField {...describe("descriptionEn", texts.descriptionEn)} />
          <TextField {...describe("venueBn", texts.venueBn)} />
          <TextField {...describe("venueEn", texts.venueEn)} />
          <DateTimeField {...describeMoment("startsAt", texts.startsAt)} hint={texts.dhakaTime} />
          <DateTimeField
            {...describeMoment("endsAt", texts.endsAt, texts.endsAtInvalid)}
            hint={texts.dhakaTime}
          />
          {!event && (
            <DateTimeField
              name="registrationClosesAt"
              required
              label={messages.event.lastMoment}
              hint={texts.dhakaTime}
              error={
                invalidFields.includes("registrationClosesAt") ? texts.deadlineInvalid : undefined
              }
            />
          )}
          <TextField
            {...describe("slug", texts.slug, texts.slugInvalid)}
            hint={texts.slugHint}
            placeholder="reunion-2027"
            autoCapitalize="none"
          />
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" isLoading={isSaving}>
            {event ? messages.common.save : texts.createEvent}
          </Button>
          <SaveResult isSaved={isSaved} errorMessage={errorMessage} />
        </div>
      </form>
    </Card>
  );
}

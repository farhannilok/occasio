"use client";

import {
  type EventWithTickets,
  MAX_TICKETS_PER_GUEST,
  type Register,
  registerSchema,
  registrationSchema,
} from "@occasio/contracts";
import { fillMessage, formatTaka, toLocaleDigits } from "@occasio/i18n";
import { Button, Card } from "@occasio/ui";
import { UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { SaveResult } from "@/form/save-result";
import { useSave } from "@/form/use-save";
import { useLocale } from "@/locale/locale-provider";
import { isMissingSize, type Person, PersonFields } from "./person-fields";

interface RegistrationFormProps {
  event: EventWithTickets;
  /** What the guest chose earlier but did not pay for, or one empty person. */
  initialTickets: Register["tickets"];
}

export function RegistrationForm({ event, initialTickets }: RegistrationFormProps) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const texts = messages.registration;
  const { save, isSaving, errorMessage } = useSave();
  // The keys let React follow each person when someone above them is removed.
  const [people, setPeople] = useState<Person[]>(() =>
    initialTickets.map((ticket, index) => ({ ...ticket, key: index })),
  );
  const [showsErrors, setShowsErrors] = useState(false);

  const priceOf = (person: Person) =>
    event.ticketTypes.find(({ id }) => id === person.ticketTypeId)?.pricePaisa ?? 0;
  const total = people.reduce((sum, person) => sum + priceOf(person), 0);

  function change(key: number, changed: Partial<Person>) {
    setPeople(people.map((person) => (person.key === key ? { ...person, ...changed } : person)));
  }

  function addPerson() {
    const last = people.at(-1);
    // A family usually takes the same ticket.
    const ticketTypeId = last?.ticketTypeId ?? "";
    setPeople([...people, { key: (last?.key ?? 0) + 1, ticketTypeId, attendeeName: "" }]);
    setShowsErrors(false);
  }

  function submit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    const input = registerSchema.safeParse({ tickets: people });
    const isComplete =
      input.success && !people.some((person) => isMissingSize(person, event.ticketTypes));
    setShowsErrors(!isComplete);
    if (!isComplete) return;
    save("POST", `/events/${event.slug}/registration`, input.data, (registration) =>
      router.push(`/registrations/${registrationSchema.parse(registration).id}`),
    );
  }

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-4">
      {people.map((person, index) => (
        <PersonFields
          key={person.key}
          person={person}
          number={index + 1}
          ticketTypes={event.ticketTypes}
          showsErrors={showsErrors}
          onChange={(changed) => change(person.key, changed)}
          onRemove={
            people.length > 1
              ? () => setPeople(people.filter(({ key }) => key !== person.key))
              : undefined
          }
        />
      ))}
      {people.length < MAX_TICKETS_PER_GUEST && (
        <Button type="button" variant="outline" onClick={addPerson} disabled={isSaving}>
          <UserPlus aria-hidden="true" />
          {texts.addPerson}
        </Button>
      )}

      <Card className="grid gap-3">
        <p className="flex justify-between gap-3 text-lg font-semibold" aria-live="polite">
          <span>
            {fillMessage(texts.ticketCount, {
              count: toLocaleDigits(String(people.length), locale),
            })}
          </span>
          <span>{formatTaka(total, locale)}</span>
        </p>
        <Button type="submit" variant="highlight" size="lg" isLoading={isSaving}>
          {messages.common.continue}
        </Button>
        <p className="text-center text-sm text-muted-foreground">{texts.placeKept}</p>
        <SaveResult isSaved={false} errorMessage={errorMessage} />
      </Card>
    </form>
  );
}

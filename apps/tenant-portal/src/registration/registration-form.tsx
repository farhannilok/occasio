"use client";

import {
  type EventWithTickets,
  findMissingDetails,
  type GuestProfile,
  MAX_TICKETS_PER_GUEST,
  PROFILE_FIELDS,
  type Register,
  registerSchema,
  registrationSchema,
} from "@occasio/contracts";
import { fillMessage, formatTaka, toLocaleDigits } from "@occasio/i18n";
import { Button, Card } from "@occasio/ui";
import { UserPlus } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { findInvalidFields } from "@/form/find-invalid-fields";
import { SaveResult } from "@/form/save-result";
import { useSave } from "@/form/use-save";
import { GuestDetailFields, readWrittenDetails } from "@/guest/guest-detail-fields";
import { useLocale } from "@/locale/locale-provider";
import { isMissingSize, type Person, PersonFields } from "./person-fields";

interface RegistrationFormProps {
  event: EventWithTickets;
  /** What the guest chose earlier but did not pay for, or one empty person. */
  initialTickets: Register["tickets"];
  guest: GuestProfile;
  /** False for a guest who already has a ticket and now registers others only. */
  isGuestComing: boolean;
}

export function RegistrationForm({
  event,
  initialTickets,
  guest,
  isGuestComing,
}: RegistrationFormProps) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const texts = messages.registration;
  const { save, isSaving, errorMessage } = useSave();
  // The keys let React follow each person when someone above them is removed.
  const [people, setPeople] = useState<Person[]>(() =>
    initialTickets.map((ticket, index) => ({ ...ticket, key: index })),
  );
  const [showsErrors, setShowsErrors] = useState(false);
  const [invalidDetails, setInvalidDetails] = useState<string[]>([]);
  const asksDetails =
    isGuestComing && Object.values(event.requestedDetails).some((level) => level !== "hidden");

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

  /** Takes a message away as soon as the guest starts to correct that field. */
  function clearError({ target }: FormEvent<HTMLFormElement>) {
    if (!(target instanceof HTMLInputElement)) return;
    setInvalidDetails(invalidDetails.filter((name) => name !== target.name));
  }

  function submit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    const details = readWrittenDetails(new FormData(submitEvent.currentTarget));
    const wrongDetails = findInvalidFields(details);
    const missingDetails = asksDetails
      ? findMissingDetails(event.requestedDetails, { ...guest, ...details.data })
      : [];
    setInvalidDetails([...wrongDetails, ...missingDetails.map((name) => PROFILE_FIELDS[name])]);

    const input = registerSchema.safeParse({ tickets: people, guestDetails: details.data });
    const isComplete =
      input.success &&
      details.success &&
      missingDetails.length === 0 &&
      !people.some((person) => isMissingSize(person, event.ticketTypes));
    setShowsErrors(!isComplete);
    if (!isComplete) return;
    save("POST", `/events/${event.slug}/registration`, input.data, (registration) =>
      router.push(`/registrations/${registrationSchema.parse(registration).id}`),
    );
  }

  return (
    <form onSubmit={submit} onInput={clearError} noValidate className="grid grid-cols-1 gap-4">
      {people.map((person, index) => (
        <PersonFields
          key={person.key}
          isGuest={isGuestComing && index === 0}
          person={person}
          number={index + 1}
          ticketTypes={event.ticketTypes}
          showsErrors={showsErrors}
          onChange={(changed) => change(person.key, changed)}
          onRemove={
            people.length > 1 && !(isGuestComing && index === 0)
              ? () => setPeople(people.filter(({ key }) => key !== person.key))
              : undefined
          }
        >
          {asksDetails && index === 0 && (
            <GuestDetailFields
              guest={guest}
              requested={event.requestedDetails}
              invalidFields={invalidDetails}
              // Read from the profile, so the message leaves as soon as a photo is there.
              isPhotoMissing={invalidDetails.includes("photoImageId") && !guest.photoImageId}
            />
          )}
        </PersonFields>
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

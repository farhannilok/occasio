"use client";

import {
  type EventWithTickets,
  type GuestProfile,
  registerSchema,
  registrationSchema,
} from "@occasio/contracts";
import { formatTaka } from "@occasio/i18n";
import { Button, Card, RadioCard, RadioGroup, TextField } from "@occasio/ui";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { findInvalidFields } from "@/form/find-invalid-fields";
import { SaveResult } from "@/form/save-result";
import { useSave } from "@/form/use-save";
import { chooseText } from "@/locale/choose-text";
import { useLocale } from "@/locale/locale-provider";

interface RegistrationFormProps {
  event: EventWithTickets;
  guest: GuestProfile;
}

export function RegistrationForm({ event, guest }: RegistrationFormProps) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const texts = messages.registration;
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const { save, isSaving, errorMessage } = useSave();
  const available = event.ticketTypes.filter((ticketType) => !ticketType.isSoldOut);

  function submit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    const form = new FormData(submitEvent.currentTarget);
    const input = registerSchema.safeParse(Object.fromEntries(form));
    setInvalidFields(findInvalidFields(input));
    if (!input.success) return;
    save("POST", `/events/${event.slug}/registration`, input.data, (registration) =>
      router.push(`/registrations/${registrationSchema.parse(registration).id}`),
    );
  }

  return (
    <Card>
      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-6">
        <fieldset className="grid grid-cols-1 gap-3">
          <legend className="mb-3 font-medium">
            {texts.chooseTicket}
            <span aria-hidden="true" className="text-destructive">
              {" *"}
            </span>
          </legend>
          <RadioGroup
            name="ticketTypeId"
            // With only one ticket there is nothing to choose.
            defaultValue={available.length === 1 ? available[0]?.id : undefined}
            aria-label={texts.chooseTicket}
          >
            {event.ticketTypes.map((ticketType) => (
              <RadioCard key={ticketType.id} value={ticketType.id} disabled={ticketType.isSoldOut}>
                <span className="mr-auto min-w-0">
                  <span className="block font-medium">
                    {chooseText(locale, ticketType.nameBn, ticketType.nameEn)}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {chooseText(locale, ticketType.descriptionBn, ticketType.descriptionEn)}
                  </span>
                </span>
                <span className="shrink-0 font-semibold text-primary">
                  {ticketType.isSoldOut && texts.soldOut}
                  {!ticketType.isSoldOut &&
                    (ticketType.pricePaisa === 0
                      ? messages.event.free
                      : formatTaka(ticketType.pricePaisa, locale))}
                </span>
              </RadioCard>
            ))}
          </RadioGroup>
          {invalidFields.includes("ticketTypeId") && (
            <p role="alert" className="text-sm text-destructive">
              {texts.ticketMissing}
            </p>
          )}
        </fieldset>

        <TextField
          name="attendeeName"
          required
          label={texts.attendeeName}
          hint={texts.attendeeNameHint}
          error={invalidFields.includes("attendeeName") ? texts.attendeeNameInvalid : undefined}
          defaultValue={guest.name ?? ""}
          autoComplete="name"
        />
        <div className="grid gap-3">
          <Button type="submit" variant="highlight" size="lg" isLoading={isSaving}>
            {messages.common.continue}
          </Button>
          <p className="text-center text-sm text-muted-foreground">{texts.placeKept}</p>
          <SaveResult isSaved={false} errorMessage={errorMessage} />
        </div>
      </form>
    </Card>
  );
}

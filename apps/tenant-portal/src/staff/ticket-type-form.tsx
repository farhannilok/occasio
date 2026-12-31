"use client";

import {
  type Goody,
  type TicketType,
  type TicketTypeDetails,
  ticketTypeDetailsSchema,
} from "@occasio/contracts";
import { Button, CheckboxField, TextField } from "@occasio/ui";
import { type FormEvent, useState } from "react";
import { findInvalidFields } from "@/form/find-invalid-fields";
import { SaveResult } from "@/form/save-result";
import { useSave } from "@/form/use-save";
import { useLocale } from "@/locale/locale-provider";
import { GoodiesFields } from "./goodies-fields";

const PAISA_PER_TAKA = 100;

interface TicketTypeFormProps {
  eventId: string;
  /** Leave out to add a new one. */
  ticketType?: TicketType;
}

export function TicketTypeForm({ eventId, ticketType }: TicketTypeFormProps) {
  const { messages } = useLocale();
  const texts = messages.staff;
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const [goodies, setGoodies] = useState<Goody[]>(ticketType?.goodies ?? []);
  const { save, isSaving, isSaved, errorMessage } = useSave();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const readNumber = (name: string) => Number(form.get(name) || Number.NaN);
    const parsed = ticketTypeDetailsSchema.safeParse({
      ...Object.fromEntries(form),
      // Staff type taka. Rounding removes the tiny errors computers make with decimals.
      pricePaisa: Math.round(readNumber("pricePaisa") * PAISA_PER_TAKA),
      capacity: readNumber("capacity"),
      goodies,
      isActive: form.has("isActive"),
    });
    setInvalidFields(findInvalidFields(parsed));
    if (!parsed.success) return;

    if (ticketType) save("PUT", `/staff/events/ticket-types/${ticketType.id}`, parsed.data);
    else save("POST", `/staff/events/${eventId}/ticket-types`, parsed.data);
  }

  const describe = (name: keyof TicketTypeDetails, label: string) => ({
    name,
    label,
    error: invalidFields.includes(name) ? texts.fieldInvalid : undefined,
  });

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5">
      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
        <TextField
          {...describe("nameBn", texts.ticketNameBn)}
          required
          defaultValue={ticketType?.nameBn}
        />
        <TextField
          {...describe("nameEn", texts.ticketNameEn)}
          required
          defaultValue={ticketType?.nameEn}
        />
        <TextField
          {...describe("descriptionBn", texts.ticketDescriptionBn)}
          defaultValue={ticketType?.descriptionBn}
        />
        <TextField
          {...describe("descriptionEn", texts.ticketDescriptionEn)}
          defaultValue={ticketType?.descriptionEn}
        />
        <TextField
          {...describe("pricePaisa", texts.price)}
          required
          type="number"
          inputMode="decimal"
          min={0}
          step="any"
          hint={texts.priceHint}
          defaultValue={ticketType && ticketType.pricePaisa / PAISA_PER_TAKA}
        />
        <TextField
          {...describe("capacity", texts.capacity)}
          required
          type="number"
          inputMode="numeric"
          min={1}
          defaultValue={ticketType?.capacity}
        />
      </div>
      <GoodiesFields
        goodies={goodies}
        onChange={setGoodies}
        showsErrors={invalidFields.includes("goodies")}
      />
      <CheckboxField
        name="isActive"
        label={texts.ticketIsActive}
        defaultChecked={ticketType?.isActive ?? true}
      />
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" isLoading={isSaving}>
          {ticketType ? messages.common.save : texts.addTicket}
        </Button>
        <SaveResult isSaved={isSaved} errorMessage={errorMessage} />
      </div>
    </form>
  );
}

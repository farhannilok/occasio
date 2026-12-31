"use client";

import {
  asksForSize,
  type OfferedTicketType,
  type Register,
  registerSchema,
} from "@occasio/contracts";
import { fillMessage, formatTaka, toLocaleDigits } from "@occasio/i18n";
import {
  Button,
  Card,
  Field,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  TextField,
} from "@occasio/ui";
import { X } from "lucide-react";
import type { ReactNode } from "react";
import { chooseText } from "@/locale/choose-text";
import { useLocale } from "@/locale/locale-provider";
import { SizeField } from "./size-field";

export type Person = Register["tickets"][number] & { key: number };

export function isMissingSize(person: Person, ticketTypes: OfferedTicketType[]): boolean {
  const chosen = ticketTypes.find(({ id }) => id === person.ticketTypeId);
  return chosen !== undefined && asksForSize(chosen) && !person.size;
}

const { ticketTypeId: typeSchema, attendeeName: nameSchema } =
  registerSchema.shape.tickets.element.shape;

interface PersonFieldsProps {
  person: Person;
  /** True when this is the logged-in guest, and false for someone they bring along. */
  isGuest: boolean;
  /** 1 for the first person in the form. */
  number: number;
  ticketTypes: OfferedTicketType[];
  showsErrors: boolean;
  onChange: (changed: Partial<Person>) => void;
  /** Missing when this is the only person. */
  onRemove?: () => void;
  /** More questions about this person. */
  children?: ReactNode;
}

/** The name and ticket of one person attending. */
export function PersonFields({
  person,
  isGuest,
  number,
  ticketTypes,
  showsErrors,
  onChange,
  onRemove,
  children,
}: PersonFieldsProps) {
  const { locale, messages } = useLocale();
  const texts = messages.registration;
  const title = isGuest
    ? texts.you
    : fillMessage(texts.person, { number: toLocaleDigits(String(number), locale) });
  const chosen = ticketTypes.find(({ id }) => id === person.ticketTypeId);
  const isNameMissing = showsErrors && !nameSchema.safeParse(person.attendeeName).success;
  const sizedGoody = chosen?.goodies.find((goody) => goody.needsSize);
  const isTypeMissing = showsErrors && !typeSchema.safeParse(person.ticketTypeId).success;

  function describePrice({ isSoldOut, pricePaisa }: OfferedTicketType): string {
    if (isSoldOut) return texts.soldOut;
    return pricePaisa === 0 ? messages.event.free : formatTaka(pricePaisa, locale);
  }

  return (
    <Card>
      <fieldset className="grid grid-cols-1 gap-4">
        <legend className="sr-only">{title}</legend>
        <div className="flex min-h-8 items-center justify-between">
          <p aria-hidden="true" className="font-semibold">
            {title}
          </p>
          {onRemove && (
            <Button
              type="button"
              variant="ghost"
              size="icon-sm"
              onClick={onRemove}
              aria-label={fillMessage(texts.removePerson, { person: title })}
            >
              <X aria-hidden="true" />
            </Button>
          )}
        </div>
        <TextField
          name={`attendeeName-${person.key}`}
          required
          label={texts.attendeeName}
          hint={texts.attendeeNameHint}
          error={isNameMissing ? texts.attendeeNameInvalid : undefined}
          value={person.attendeeName}
          onChange={(event) => onChange({ attendeeName: event.target.value })}
          autoComplete={isGuest ? "name" : "off"}
        />
        <Field
          label={texts.ticketType}
          required
          hint={chosen && chooseText(locale, chosen.descriptionBn, chosen.descriptionEn)}
          error={isTypeMissing ? texts.ticketMissing : undefined}
        >
          {(control) => (
            <Select
              value={person.ticketTypeId}
              onValueChange={(ticketTypeId) => onChange({ ticketTypeId })}
            >
              <SelectTrigger {...control} className="w-full">
                <SelectValue placeholder={texts.chooseTicket} />
              </SelectTrigger>
              <SelectContent>
                {ticketTypes.map((ticketType) => (
                  <SelectItem
                    key={ticketType.id}
                    value={ticketType.id}
                    disabled={ticketType.isSoldOut}
                  >
                    {chooseText(locale, ticketType.nameBn, ticketType.nameEn)} ·{" "}
                    {describePrice(ticketType)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
        </Field>
        {sizedGoody && (
          <SizeField
            label={fillMessage(texts.size, {
              goody: chooseText(locale, sizedGoody.nameBn, sizedGoody.nameEn),
            })}
            error={
              showsErrors && isMissingSize(person, ticketTypes) ? texts.sizeMissing : undefined
            }
            size={person.size}
            onChange={(size) => onChange({ size })}
          />
        )}
        {children}
      </fieldset>
    </Card>
  );
}

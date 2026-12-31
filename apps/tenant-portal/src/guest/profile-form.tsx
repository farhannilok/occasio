"use client";

import { type GuestProfile, guestDetailsSchema, type RequestedDetails } from "@occasio/contracts";
import { toLocaleDigits } from "@occasio/i18n";
import { Button, Card, TextField } from "@occasio/ui";
import { type FormEvent, useState } from "react";
import { findInvalidFields } from "@/form/find-invalid-fields";
import { SaveResult } from "@/form/save-result";
import { useSave } from "@/form/use-save";
import { useLocale } from "@/locale/locale-provider";
import { GuestDetailFields } from "./guest-detail-fields";

/** The profile shows everything, and nothing has to be filled in. */
const EVERYTHING: RequestedDetails = {
  photo: "optional",
  nickname: "optional",
  email: "optional",
  profession: "optional",
  institute: "optional",
};

export function ProfileForm({ guest }: { guest: GuestProfile }) {
  const { locale, messages } = useLocale();
  const texts = messages.profile;
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const { save, isSaving, isSaved, errorMessage } = useSave();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = [...new FormData(event.currentTarget)];
    const details = guestDetailsSchema.safeParse(
      Object.fromEntries(form.map(([name, value]) => [name, value || null])),
    );
    setInvalidFields(findInvalidFields(details));
    if (details.success) save("PUT", "/guest/me", details.data);
  }

  return (
    <Card>
      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5">
        <div>
          <p className="text-sm text-muted-foreground">{texts.phone}</p>
          <p className="font-medium">{toLocaleDigits(guest.phone, locale)}</p>
        </div>
        <TextField
          name="name"
          label={texts.name}
          defaultValue={guest.name ?? ""}
          autoComplete="name"
          error={invalidFields.includes("name") ? texts.fieldInvalid : undefined}
        />
        <GuestDetailFields guest={guest} requested={EVERYTHING} invalidFields={invalidFields} />
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" isLoading={isSaving}>
            {messages.common.save}
          </Button>
          <SaveResult isSaved={isSaved} errorMessage={errorMessage} />
        </div>
      </form>
    </Card>
  );
}

"use client";

import {
  type Organization,
  type OrganizationDetails,
  organizationDetailsSchema,
} from "@occasio/contracts";
import { Button, Card, TextField } from "@occasio/ui";
import { type FormEvent, useState } from "react";
import { findInvalidFields } from "@/form/find-invalid-fields";
import { SaveResult } from "@/form/save-result";
import { useSave } from "@/form/use-save";
import { useLocale } from "@/locale/locale-provider";

export function OrganizationForm({ organization }: { organization: Organization }) {
  const { messages } = useLocale();
  const texts = messages.settings;
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const { save, isSaving, isSaved, errorMessage } = useSave();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const details = organizationDetailsSchema.safeParse({
      ...Object.fromEntries(form),
      // Left empty means there is none.
      contactPhone: form.get("contactPhone") || null,
      contactEmail: form.get("contactEmail") || null,
    });
    setInvalidFields(findInvalidFields(details));
    if (details.success) save("PUT", "/staff/organization", details.data);
  }

  const describe = (name: keyof OrganizationDetails) => ({
    name,
    label: texts[name],
    defaultValue: organization[name] ?? "",
    error: invalidFields.includes(name) ? messages.staff.fieldInvalid : undefined,
  });

  return (
    <Card>
      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5">
        <h2 className="text-lg font-semibold">{texts.details}</h2>
        <TextField {...describe("nameBn")} required />
        <TextField {...describe("nameEn")} required />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField {...describe("shortNameBn")} required hint={texts.shortNameHint} />
          <TextField {...describe("shortNameEn")} required hint={texts.shortNameHint} />
          <TextField {...describe("contactPhone")} type="tel" hint={texts.contactHint} />
          <TextField {...describe("contactEmail")} type="email" hint={texts.contactHint} />
        </div>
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

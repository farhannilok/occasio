"use client";

import {
  type ManagedOrganization,
  type OwnerDetails,
  ownerDetailsSchema,
} from "@occasio/contracts";
import { Button, Card, TextField } from "@occasio/ui";
import { findInvalidFields, SaveResult, useLocale, useSave } from "@occasio/web";
import { type FormEvent, useState } from "react";

interface OwnerFormProps {
  organizationId: string;
  owner: ManagedOrganization["owner"];
}

export function OwnerForm({ organizationId, owner }: OwnerFormProps) {
  const { messages } = useLocale();
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const { save, isSaving, isSaved, errorMessage } = useSave();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const details = ownerDetailsSchema.safeParse(
      Object.fromEntries(new FormData(event.currentTarget)),
    );
    setInvalidFields(findInvalidFields(details));
    if (details.success) {
      save("PUT", `/platform/organizations/${organizationId}/owner`, details.data);
    }
  }

  const describe = (name: keyof OwnerDetails) => ({
    name,
    label: messages.members[name],
    required: true,
    defaultValue: owner[name],
    error: invalidFields.includes(name) ? messages.staff.fieldInvalid : undefined,
    // Otherwise the browser fills in the details of whoever is typing.
    autoComplete: "off",
  });

  return (
    <Card>
      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5">
        <div className="grid gap-1">
          <h2 className="text-lg font-semibold">{messages.roles.owner}</h2>
          <p className="text-sm text-muted-foreground">{messages.platform.ownerChangeHint}</p>
        </div>
        <TextField {...describe("name")} />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField {...describe("phone")} type="tel" />
          <TextField {...describe("email")} type="email" />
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

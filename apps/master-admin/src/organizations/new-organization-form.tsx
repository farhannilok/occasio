"use client";

import { createdOrganizationSchema, createOrganizationSchema } from "@occasio/contracts";
import { fillMessage } from "@occasio/i18n";
import { Button, Card, TextField } from "@occasio/ui";
import {
  findInvalidFields,
  SaveResult,
  TemporaryPasswordPanel,
  useLocale,
  useSave,
} from "@occasio/web";
import { ExternalLink } from "lucide-react";
import Link from "next/link";
import { type FormEvent, useState } from "react";
import { ORGANIZATIONS_PATH } from "./organization-list-query";

const organizationSchema = createOrganizationSchema.omit({ owner: true });
const ownerSchema = createOrganizationSchema.shape.owner;

interface CreatedSite {
  ownerName: string;
  password: string;
  address: string;
}

export function NewOrganizationForm({ siteDomain }: { siteDomain: string }) {
  const { messages } = useLocale();
  const texts = messages.platform;
  const [slug, setSlug] = useState("");
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const [created, setCreated] = useState<CreatedSite | null>(null);
  const { save, isSaving, errorMessage } = useSave();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    // No field of the owner shares its name with one of the organization.
    const organization = organizationSchema.safeParse(fields);
    const owner = ownerSchema.safeParse(fields);
    setInvalidFields([...findInvalidFields(organization), ...findInvalidFields(owner)]);
    if (!organization.success || !owner.success) return;

    const input = { ...organization.data, owner: owner.data };
    save("POST", "/platform/organizations", input, (data) =>
      setCreated({
        ownerName: owner.data.name,
        password: createdOrganizationSchema.parse(data).temporaryPassword,
        address: `${organization.data.slug}.${siteDomain}/admin`,
      }),
    );
  }

  if (created) {
    return (
      <>
        <Card className="grid grid-cols-1 gap-2">
          <h2 className="text-lg font-semibold">{texts.created}</h2>
          <p className="text-sm text-muted-foreground">{texts.createdHint}</p>
          <a
            href={`//${created.address}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 justify-self-start font-medium text-primary wrap-anywhere hover:underline"
          >
            {created.address}
            <ExternalLink aria-hidden="true" className="size-4 shrink-0" />
          </a>
        </Card>
        <TemporaryPasswordPanel name={created.ownerName} password={created.password}>
          <Button asChild>
            <Link href={ORGANIZATIONS_PATH}>{messages.members.done}</Link>
          </Button>
        </TemporaryPasswordPanel>
      </>
    );
  }

  const describe = (name: string, error = messages.staff.fieldInvalid) => ({
    name,
    required: true,
    error: invalidFields.includes(name) ? error : undefined,
    // Otherwise the browser fills in the details of whoever is typing.
    autoComplete: "off",
  });

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-6">
      <Card className="grid grid-cols-1 gap-5">
        <h2 className="text-lg font-semibold">{messages.settings.details}</h2>
        <TextField {...describe("nameBn")} label={messages.settings.nameBn} />
        <TextField {...describe("nameEn")} label={messages.settings.nameEn} />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField
            {...describe("shortNameBn")}
            label={messages.settings.shortNameBn}
            hint={messages.settings.shortNameHint}
          />
          <TextField
            {...describe("shortNameEn")}
            label={messages.settings.shortNameEn}
            hint={messages.settings.shortNameHint}
          />
        </div>
        <TextField
          {...describe("slug", texts.slugInvalid)}
          label={texts.slug}
          hint={fillMessage(texts.slugHint, { address: `${slug || "adsn"}.${siteDomain}` })}
          value={slug}
          onChange={(event) => setSlug(event.target.value.trim().toLowerCase())}
          autoCapitalize="none"
          spellCheck={false}
        />
      </Card>
      <Card className="grid grid-cols-1 gap-5">
        <div className="grid gap-1">
          <h2 className="text-lg font-semibold">{messages.roles.owner}</h2>
          <p className="text-sm text-muted-foreground">{texts.ownerHint}</p>
        </div>
        <TextField {...describe("name")} label={messages.members.name} />
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
          <TextField {...describe("phone")} label={messages.members.phone} type="tel" />
          <TextField {...describe("email")} label={messages.members.email} type="email" />
        </div>
      </Card>
      <div className="flex flex-wrap items-center gap-4">
        <Button type="submit" isLoading={isSaving}>
          {texts.create}
        </Button>
        <SaveResult isSaved={false} errorMessage={errorMessage} />
      </div>
    </form>
  );
}

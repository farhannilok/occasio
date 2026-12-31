"use client";

import { fillMessage } from "@occasio/i18n";
import { Button, Card, TextField } from "@occasio/ui";
import { useLocale } from "@occasio/web";
import { type FormEvent, useState } from "react";
import { readSlug } from "./read-slug";

/** Nobody logs in here. Each organization has a login at its own address. */
export function LoginForm({ siteDomain }: { siteDomain: string }) {
  const texts = useLocale().messages.marketing;
  const [typed, setTyped] = useState("");
  const [isInvalid, setIsInvalid] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const slug = readSlug(typed, siteDomain);
    setIsInvalid(slug === null);
    if (!slug) return;
    // Enter counts as pressing the first button, which is the one for guests.
    const { submitter } = event.nativeEvent as SubmitEvent;
    const path = submitter?.dataset.path ?? "/login";
    window.location.assign(`//${slug}.${siteDomain}${path}`);
  }

  return (
    <Card>
      <form onSubmit={submit} noValidate className="grid gap-6">
        <div className="grid gap-2">
          <h1 className="text-2xl font-semibold">{texts.loginTitle}</h1>
          <p className="text-muted-foreground">{texts.loginIntroduction}</p>
        </div>
        <TextField
          name="organization"
          required
          label={texts.organizationAddress}
          hint={fillMessage(texts.organizationAddressHint, { address: `adsn.${siteDomain}` })}
          error={isInvalid ? texts.organizationAddressInvalid : undefined}
          value={typed}
          onChange={(event) => setTyped(event.target.value)}
          autoCapitalize="none"
          autoComplete="off"
          spellCheck={false}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Button type="submit" data-path="/login">
            {texts.guestLogin}
          </Button>
          <Button type="submit" variant="outline" data-path="/admin/login">
            {texts.staffLogin}
          </Button>
        </div>
      </form>
    </Card>
  );
}

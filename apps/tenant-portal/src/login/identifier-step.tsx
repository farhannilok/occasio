"use client";

import { identifierSchema } from "@occasio/contracts";
import { Button, TextField } from "@occasio/ui";
import { type FormEvent, useState, useTransition } from "react";
import { useApiError } from "@/api/use-api-error";
import { useLocale } from "@/locale/locale-provider";
import type { SentCode } from "./login-form";
import { requestLoginCode } from "./request-login-code";

export function IdentifierStep({ onSent }: { onSent: (sentCode: SentCode) => void }) {
  const { messages } = useLocale();
  const [isInvalid, setIsInvalid] = useState(false);
  const [isSending, startSending] = useTransition();
  const apiError = useApiError();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const typed = new FormData(event.currentTarget).get("identifier");
    const identifier = identifierSchema.safeParse(typed);
    setIsInvalid(!identifier.success);
    apiError.show(null);
    if (!identifier.success) return;

    startSending(async () => {
      const result = await requestLoginCode(identifier.data);
      if (result.error) apiError.show(result.error);
      else onSent(result.sentCode);
    });
  }

  return (
    <form onSubmit={submit} noValidate className="grid gap-6">
      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold">{messages.login.title}</h1>
        <p className="text-muted-foreground">{messages.login.introduction}</p>
      </div>
      <TextField
        name="identifier"
        label={messages.login.identifier}
        hint={messages.login.identifierHint}
        error={isInvalid ? messages.login.identifierInvalid : apiError.message}
        placeholder="01XXXXXXXXX"
        autoComplete="username"
      />
      <Button type="submit" disabled={isSending || apiError.isWaiting}>
        {isSending ? messages.common.loading : messages.login.sendCode}
      </Button>
    </form>
  );
}

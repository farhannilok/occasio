"use client";

import { Button, Card, PasswordField, TextField } from "@occasio/ui";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import type { ZodType } from "zod";
import { sendToApi } from "../api/browser";
import { useApiError } from "../api/use-api-error";
import { findInvalidFields } from "../form/find-invalid-fields";
import { useLocale } from "../locale/locale-provider";

interface PasswordLoginFormProps {
  title: string;
  introduction: string;
  /** What people type besides their password, such as an email. */
  identifier: { name: string; label: string; error: string };
  schema: ZodType<object>;
  /** Where the API checks the login. */
  path: string;
  /** The page to show afterwards. */
  nextPath: string;
}

export function PasswordLoginForm({
  title,
  introduction,
  identifier,
  schema,
  path,
  nextPath,
}: PasswordLoginFormProps) {
  const router = useRouter();
  const { messages } = useLocale();
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const [isSending, startSending] = useTransition();
  const apiError = useApiError();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const login = schema.safeParse(Object.fromEntries(new FormData(event.currentTarget)));
    setInvalidFields(findInvalidFields(login));
    apiError.show(null);
    if (!login.success) return;

    startSending(async () => {
      const result = await sendToApi(path, login.data);
      if (result.error) {
        apiError.show(result.error);
        return;
      }
      // Keeps the button loading until the next page is on the screen.
      startSending(() => {
        router.replace(nextPath);
        router.refresh();
      });
    });
  }

  return (
    <Card>
      <form onSubmit={submit} noValidate className="grid gap-6">
        <div className="grid gap-2">
          <h1 className="text-2xl font-semibold">{title}</h1>
          <p className="text-muted-foreground">{introduction}</p>
        </div>
        <TextField
          name={identifier.name}
          required
          label={identifier.label}
          autoComplete="username"
          error={invalidFields.includes(identifier.name) ? identifier.error : undefined}
        />
        <PasswordField
          name="password"
          required
          label={messages.staff.password}
          showLabel={messages.staff.showPassword}
          hideLabel={messages.staff.hidePassword}
          autoComplete="current-password"
          error={
            invalidFields.includes("password") ? messages.staff.passwordMissing : apiError.message
          }
        />
        <Button type="submit" isLoading={isSending} disabled={apiError.isWaiting}>
          {messages.common.logIn}
        </Button>
      </form>
    </Card>
  );
}

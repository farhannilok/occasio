"use client";

import { passwordLoginSchema } from "@occasio/contracts";
import { Button, Card, PasswordField, TextField } from "@occasio/ui";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { sendToApi } from "@/api/browser";
import { useApiError } from "@/api/use-api-error";
import { findInvalidFields } from "@/form/find-invalid-fields";
import { useLocale } from "@/locale/locale-provider";

export function StaffLoginForm() {
  const router = useRouter();
  const { messages } = useLocale();
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const [isSending, startSending] = useTransition();
  const apiError = useApiError();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const login = passwordLoginSchema.safeParse(
      Object.fromEntries(new FormData(event.currentTarget)),
    );
    setInvalidFields(findInvalidFields(login));
    apiError.show(null);
    if (!login.success) return;

    startSending(async () => {
      const result = await sendToApi("/staff/login", login.data);
      if (result.error) {
        apiError.show(result.error);
        return;
      }
      // Keeps the button loading until the next page is on the screen.
      startSending(() => {
        router.replace("/admin");
        router.refresh();
      });
    });
  }

  return (
    <Card>
      <form onSubmit={submit} noValidate className="grid gap-6">
        <div className="grid gap-2">
          <h1 className="text-2xl font-semibold">{messages.staff.loginTitle}</h1>
          <p className="text-muted-foreground">{messages.staff.loginIntroduction}</p>
        </div>
        <TextField
          name="identifier"
          required
          label={messages.staff.identifier}
          autoComplete="username"
          error={
            invalidFields.includes("identifier") ? messages.login.identifierInvalid : undefined
          }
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

"use client";

import { changePasswordSchema } from "@occasio/contracts";
import { Button, Card, PasswordField } from "@occasio/ui";
import { useRouter } from "next/navigation";
import { type FormEvent, useState } from "react";
import { findInvalidFields } from "../form/find-invalid-fields";
import { SaveResult } from "../form/save-result";
import { useSave } from "../form/use-save";
import { useLocale } from "../locale/locale-provider";

interface PasswordFormProps {
  /** Where the API receives the change. */
  path: string;
  /** The page to show afterwards. */
  nextPath: string;
  /** Someone else chose the current password. */
  isTemporary: boolean;
  /** Only for the browser's password manager, which then updates the right entry. */
  username: string;
}

export function PasswordForm({ path, nextPath, isTemporary, username }: PasswordFormProps) {
  const router = useRouter();
  const { messages } = useLocale();
  const texts = messages.members;
  const [invalidFields, setInvalidFields] = useState<string[]>([]);
  const { save, isSaving, errorMessage } = useSave();

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const passwords = changePasswordSchema.safeParse(Object.fromEntries(form));
    const isRepeated = form.get("newPassword") === form.get("repeatPassword");
    setInvalidFields([...findInvalidFields(passwords), ...(isRepeated ? [] : ["repeatPassword"])]);
    if (!passwords.success || !isRepeated) return;
    save("PUT", path, passwords.data, () => {
      router.replace(nextPath);
      router.refresh();
    });
  }

  const describe = (name: string, error: string) => ({
    name,
    required: true,
    showLabel: messages.staff.showPassword,
    hideLabel: messages.staff.hidePassword,
    error: invalidFields.includes(name) ? error : undefined,
  });

  return (
    <Card>
      <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-5">
        <div className="grid gap-2">
          <h1 className="text-2xl font-semibold">
            {isTemporary ? texts.choosePassword : texts.changePassword}
          </h1>
          <p className="text-muted-foreground">
            {isTemporary ? texts.choosePasswordHint : texts.changePasswordHint}
          </p>
        </div>
        <input type="hidden" name="username" autoComplete="username" value={username} readOnly />
        <PasswordField
          {...describe("currentPassword", messages.staff.passwordMissing)}
          label={isTemporary ? texts.currentTemporaryPassword : texts.currentPassword}
          autoComplete="current-password"
        />
        <PasswordField
          {...describe("newPassword", texts.newPasswordInvalid)}
          label={texts.newPassword}
          hint={texts.newPasswordHint}
          autoComplete="new-password"
        />
        <PasswordField
          {...describe("repeatPassword", texts.repeatPasswordInvalid)}
          label={texts.repeatPassword}
          autoComplete="new-password"
        />
        <SaveResult isSaved={false} errorMessage={errorMessage} />
        <Button type="submit" isLoading={isSaving}>
          {messages.common.save}
        </Button>
      </form>
    </Card>
  );
}

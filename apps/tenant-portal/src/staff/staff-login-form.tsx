"use client";

import { passwordLoginSchema } from "@occasio/contracts";
import { PasswordLoginForm, useLocale } from "@occasio/web";

export function StaffLoginForm() {
  const { messages } = useLocale();
  return (
    <PasswordLoginForm
      title={messages.staff.loginTitle}
      introduction={messages.staff.loginIntroduction}
      identifier={{
        name: "identifier",
        label: messages.staff.identifier,
        error: messages.login.identifierInvalid,
      }}
      schema={passwordLoginSchema}
      path="/staff/login"
      nextPath="/admin"
    />
  );
}

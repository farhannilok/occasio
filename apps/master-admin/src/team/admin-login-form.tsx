"use client";

import { platformLoginSchema } from "@occasio/contracts";
import { PasswordLoginForm, useLocale } from "@occasio/web";

export function AdminLoginForm() {
  const texts = useLocale().messages.platform;
  return (
    <PasswordLoginForm
      title={texts.loginTitle}
      introduction={texts.loginIntroduction}
      identifier={{ name: "email", label: texts.email, error: texts.emailInvalid }}
      schema={platformLoginSchema}
      path="/platform/login"
      nextPath="/"
    />
  );
}

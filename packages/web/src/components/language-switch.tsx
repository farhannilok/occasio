"use client";

import type { Locale } from "@occasio/i18n";
import { Button } from "@occasio/ui";
import { Languages } from "lucide-react";
import { useFormStatus } from "react-dom";
import { useLocale } from "../locale/locale-provider";
import { saveLocale } from "../locale/save-locale";

/** A plain form, so it works even before the page's scripts have loaded. */
export function LanguageSwitch() {
  const { locale } = useLocale();
  const otherLocale = locale === "bn" ? "en" : "bn";
  return (
    <form action={saveLocale.bind(null, otherLocale)}>
      <SwitchButton otherLocale={otherLocale} />
    </form>
  );
}

/** Apart from the form, because useFormStatus only sees a form around it. */
function SwitchButton({ otherLocale }: { otherLocale: Locale }) {
  const { messages } = useLocale();
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="ghost" size="sm" lang={otherLocale} isLoading={pending}>
      <Languages aria-hidden="true" />
      {messages.common.switchLanguage}
    </Button>
  );
}

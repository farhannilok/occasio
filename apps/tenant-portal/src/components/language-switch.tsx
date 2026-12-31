import { getMessages, type Locale } from "@occasio/i18n";
import { Button } from "@occasio/ui";
import { Languages } from "lucide-react";
import { saveLocale } from "@/locale/save-locale";

/** A plain form, so it works even before the page's scripts have loaded. */
export function LanguageSwitch({ locale }: { locale: Locale }) {
  const otherLocale = locale === "bn" ? "en" : "bn";
  return (
    <form action={saveLocale.bind(null, otherLocale)}>
      <Button type="submit" variant="ghost" size="small" lang={otherLocale}>
        <Languages aria-hidden="true" />
        {getMessages(locale).common.switchLanguage}
      </Button>
    </form>
  );
}

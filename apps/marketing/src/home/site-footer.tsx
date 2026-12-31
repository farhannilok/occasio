import { getMessages, type Locale } from "@occasio/i18n";
import { Logo } from "@occasio/ui";

export function SiteFooter({ locale }: { locale: Locale }) {
  return (
    <footer className="border-t bg-card px-4 sm:px-6">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 py-8">
        <Logo />
        <p className="text-sm text-muted-foreground">{getMessages(locale).marketing.footer}</p>
      </div>
    </footer>
  );
}

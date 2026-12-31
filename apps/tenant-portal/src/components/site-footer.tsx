import type { Organization } from "@occasio/contracts";
import { getMessages, type Locale, toLocaleDigits } from "@occasio/i18n";
import { Logo } from "@occasio/ui";

interface SiteFooterProps {
  organization: Organization;
  locale: Locale;
}

export function SiteFooter({ organization, locale }: SiteFooterProps) {
  const messages = getMessages(locale).home;
  const { contactPhone, contactEmail } = organization;

  return (
    <footer className="print:hidden border-t bg-muted">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-6 px-4 py-8 text-sm sm:px-6">
        {(contactPhone || contactEmail) && (
          <address className="grid gap-1 not-italic">
            <span className="font-medium">{messages.contact}</span>
            {contactPhone && (
              <a href={`tel:${contactPhone}`}>{toLocaleDigits(contactPhone, locale)}</a>
            )}
            {contactEmail && <a href={`mailto:${contactEmail}`}>{contactEmail}</a>}
          </address>
        )}
        <p className="flex items-center gap-2 text-muted-foreground">
          {messages.poweredBy}
          <Logo className="scale-75 text-foreground" />
        </p>
      </div>
    </footer>
  );
}

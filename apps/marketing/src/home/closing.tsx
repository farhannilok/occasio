import { getMessages, type Locale, toLocaleDigits } from "@occasio/i18n";
import { Button } from "@occasio/ui";
import { Mail, Phone } from "lucide-react";
import type { Contact } from "./read-contact";

interface ClosingProps {
  /** Null until there is a way to reach us. The page then points back to the steps. */
  contact: Contact | null;
  locale: Locale;
}

export function Closing({ contact, locale }: ClosingProps) {
  const texts = getMessages(locale).marketing;
  return (
    <section id="contact" className="scroll-mt-4 px-4 pb-16 sm:px-6 sm:pb-24">
      <div className="mx-auto grid max-w-6xl justify-items-start gap-6 rounded-2xl bg-secondary p-6 text-secondary-foreground sm:p-12">
        <div className="grid gap-3">
          <h2 className="text-3xl font-semibold text-balance">{texts.closingTitle}</h2>
          <p className="max-w-2xl">{contact ? texts.closingContact : texts.closingText}</p>
        </div>
        <div className="flex flex-wrap gap-3">
          {!contact && (
            <Button asChild size="lg">
              <a href="#how-it-works">{texts.seeHow}</a>
            </Button>
          )}
          {contact?.email && (
            <Button asChild size="lg">
              <a href={`mailto:${contact.email}`}>
                <Mail aria-hidden="true" />
                {contact.email}
              </a>
            </Button>
          )}
          {contact?.phone && (
            <Button asChild size="lg" variant={contact.email ? "outline" : "default"}>
              <a href={`tel:${contact.phone.replace(/[^+\d]/g, "")}`}>
                <Phone aria-hidden="true" />
                {toLocaleDigits(contact.phone, locale)}
              </a>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

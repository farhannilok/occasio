import type { GuestProfile } from "@occasio/contracts";
import { getMessages, type Locale, toLocaleDigits } from "@occasio/i18n";
import { Button } from "@occasio/ui";
import Link from "next/link";
import { LanguageSwitch } from "./language-switch";
import { LogOutButton } from "./log-out-button";

interface SiteHeaderProps {
  organizationName: string;
  guest: GuestProfile | null;
  locale: Locale;
}

export function SiteHeader({ organizationName, guest, locale }: SiteHeaderProps) {
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex h-16 max-w-5xl items-center gap-2 px-4 sm:px-6">
        <Link href="/" className="mr-auto truncate text-lg font-semibold">
          {organizationName}
        </Link>
        <LanguageSwitch locale={locale} />
        {guest ? (
          <>
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {guest.name ?? toLocaleDigits(guest.phone, locale)}
            </span>
            <LogOutButton path="/guest/logout" />
          </>
        ) : (
          <Button asChild size="sm">
            <Link href="/login">{getMessages(locale).common.logIn}</Link>
          </Button>
        )}
      </div>
    </header>
  );
}

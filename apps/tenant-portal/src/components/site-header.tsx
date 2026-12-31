import type { GuestProfile, Organization } from "@occasio/contracts";
import { getMessages, type Locale, toLocaleDigits } from "@occasio/i18n";
import { Button } from "@occasio/ui";
import { Ticket } from "lucide-react";
import Link from "next/link";
import { chooseText } from "@/locale/choose-text";
import { LanguageSwitch } from "./language-switch";
import { LogOutButton } from "./log-out-button";
import { ModeToggle } from "./mode-toggle";
import { OrganizationLogo } from "./organization-logo";

interface SiteHeaderProps {
  organization: Organization;
  guest: GuestProfile | null;
  locale: Locale;
}

export function SiteHeader({ organization, guest, locale }: SiteHeaderProps) {
  return (
    <header className="print:hidden border-b bg-card">
      <div className="mx-auto flex h-16 max-w-5xl items-center gap-2 px-4 sm:px-6">
        <Link href="/" className="mr-auto flex min-w-0 items-center gap-2 text-lg font-semibold">
          <OrganizationLogo organization={organization} className="size-9" />
          <span className="truncate">
            {chooseText(locale, organization.shortNameBn, organization.shortNameEn)}
          </span>
        </Link>
        <LanguageSwitch />
        <ModeToggle />
        {guest ? (
          <>
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {guest.name ?? toLocaleDigits(guest.phone, locale)}
            </span>
            <Button asChild variant="ghost" size="sm">
              <Link href="/registrations">
                <Ticket aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">
                  {getMessages(locale).registration.myTickets}
                </span>
              </Link>
            </Button>
            <LogOutButton />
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

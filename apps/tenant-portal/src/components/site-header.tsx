import type { GuestProfile, Organization } from "@occasio/contracts";
import { getMessages, type Locale, toLocaleDigits } from "@occasio/i18n";
import { Button } from "@occasio/ui";
import Link from "next/link";
import { chooseText } from "@/locale/choose-text";
import { LanguageSwitch } from "./language-switch";
import { LogOutButton } from "./log-out-button";
import { OrganizationLogo } from "./organization-logo";

interface SiteHeaderProps {
  organization: Organization;
  guest: GuestProfile | null;
  locale: Locale;
}

export function SiteHeader({ organization, guest, locale }: SiteHeaderProps) {
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex h-16 max-w-5xl items-center gap-2 px-4 sm:px-6">
        <Link href="/" className="mr-auto flex min-w-0 items-center gap-2 text-lg font-semibold">
          <OrganizationLogo organization={organization} className="size-9" />
          <span className="truncate">
            {chooseText(locale, organization.shortNameBn, organization.shortNameEn)}
          </span>
        </Link>
        <LanguageSwitch />
        {guest ? (
          <>
            <span className="hidden text-sm text-muted-foreground sm:inline">
              {guest.name ?? toLocaleDigits(guest.phone, locale)}
            </span>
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

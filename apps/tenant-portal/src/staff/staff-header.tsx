import type { StaffProfile } from "@occasio/contracts";
import { getMessages, type Locale } from "@occasio/i18n";
import Link from "next/link";
import { LanguageSwitch } from "@/components/language-switch";
import { LogOutButton } from "@/components/log-out-button";

interface StaffHeaderProps {
  organizationName: string;
  staff: StaffProfile;
  locale: Locale;
}

export function StaffHeader({ organizationName, staff, locale }: StaffHeaderProps) {
  const messages = getMessages(locale);
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-2 px-4 sm:px-6">
        <Link href="/admin" className="mr-auto min-w-0 leading-tight">
          <span className="block truncate font-semibold">{organizationName}</span>
          <span className="block text-xs text-muted-foreground">{messages.staff.area}</span>
        </Link>
        <LanguageSwitch locale={locale} />
        <span className="hidden text-right text-sm leading-tight sm:block">
          {staff.name}
          <span className="block text-xs text-muted-foreground">{messages.roles[staff.role]}</span>
        </span>
        <LogOutButton path="/staff/logout" />
      </div>
    </header>
  );
}

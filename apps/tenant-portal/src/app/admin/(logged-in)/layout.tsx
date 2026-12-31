import { getMessages } from "@occasio/i18n";
import { SIDEBAR_COOKIE_NAME, SidebarProvider, SidebarTrigger } from "@occasio/ui";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { readOrganization } from "@/api/server";
import { requireStaff } from "@/api/staff";
import { LanguageSwitch } from "@/components/language-switch";
import { ModeToggle } from "@/components/mode-toggle";
import { readLocale } from "@/locale/read-locale";
import { StaffSidebar } from "@/staff/staff-sidebar";

export default async function LoggedInLayout({ children }: { children: ReactNode }) {
  const staff = await requireStaff();
  const organization = await readOrganization();
  if (!organization) notFound();

  const locale = await readLocale();
  const wasFolded = (await cookies()).get(SIDEBAR_COOKIE_NAME)?.value === "false";
  return (
    <SidebarProvider isExpandedAtFirst={!wasFolded}>
      <StaffSidebar organization={organization} staff={staff} />
      <div className="min-w-0 flex-1">
        <header className="flex h-14 items-center justify-between border-b bg-card px-3 sm:px-5">
          <SidebarTrigger label={getMessages(locale).staff.toggleMenu} />
          <div className="flex items-center gap-1">
            <LanguageSwitch />
            <ModeToggle />
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
      </div>
    </SidebarProvider>
  );
}

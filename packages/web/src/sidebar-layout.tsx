import { getMessages } from "@occasio/i18n";
import { SIDEBAR_COOKIE_NAME, SidebarProvider, SidebarTrigger } from "@occasio/ui";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import { LanguageSwitch } from "./components/language-switch";
import { ModeToggle } from "./components/mode-toggle";
import { readLocale } from "./locale/read-locale";

interface SidebarLayoutProps {
  sidebar: ReactNode;
  /** Leave out where the colours are always dark. */
  hasModeToggle?: boolean;
  children: ReactNode;
}

/** The frame around every logged-in page: a menu on the left and a bar on top. */
export async function SidebarLayout({ sidebar, hasModeToggle, children }: SidebarLayoutProps) {
  const locale = await readLocale();
  const wasFolded = (await cookies()).get(SIDEBAR_COOKIE_NAME)?.value === "false";
  return (
    <SidebarProvider isExpandedAtFirst={!wasFolded}>
      {sidebar}
      <div className="min-w-0 flex-1">
        <header className="flex h-14 items-center justify-between border-b bg-card px-3 sm:px-5">
          <SidebarTrigger label={getMessages(locale).staff.toggleMenu} />
          <div className="flex items-center gap-1">
            <LanguageSwitch />
            {hasModeToggle && <ModeToggle />}
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
      </div>
    </SidebarProvider>
  );
}

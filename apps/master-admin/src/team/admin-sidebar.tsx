"use client";

import type { PlatformAdmin } from "@occasio/contracts";
import {
  LogoMark,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  Spinner,
  useSidebar,
} from "@occasio/ui";
import { useLocale, useLogOut } from "@occasio/web";
import { Building2, KeyRound, LogOut } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ORGANIZATIONS_PATH } from "@/organizations/organization-list-query";

export function AdminSidebar({ admin }: { admin: PlatformAdmin }) {
  const pathname = usePathname();
  const { messages } = useLocale();
  const { setIsOpenOnMobile } = useSidebar();
  const { logOut, isLeaving } = useLogOut("/platform/logout");
  const texts = messages.platform;
  const links = [{ href: ORGANIZATIONS_PATH, label: texts.organizations, icon: Building2 }];

  return (
    <Sidebar title={texts.area}>
      <SidebarHeader>
        <SidebarMenuButton asChild isLarge tooltip="occasio">
          <Link href="/" onClick={() => setIsOpenOnMobile(false)}>
            {/* The button makes an icon directly inside it small. */}
            <span className="grid shrink-0">
              <LogoMark className="size-8" />
            </span>
            <span className="grid leading-tight">
              <span className="truncate font-semibold">occasio</span>
              <span className="truncate text-xs text-muted-foreground">{texts.area}</span>
            </span>
          </Link>
        </SidebarMenuButton>
      </SidebarHeader>

      <SidebarContent>
        <SidebarMenu>
          {links.map(({ href, label, icon: Icon }) => {
            const isActive = pathname === href || pathname.startsWith(`${href}/`);
            return (
              <li key={href}>
                <SidebarMenuButton asChild tooltip={label} isActive={isActive}>
                  <Link
                    href={href}
                    aria-current={isActive ? "page" : undefined}
                    onClick={() => setIsOpenOnMobile(false)}
                  >
                    <Icon aria-hidden="true" />
                    <span>{label}</span>
                  </Link>
                </SidebarMenuButton>
              </li>
            );
          })}
        </SidebarMenu>
      </SidebarContent>

      <SidebarFooter>
        <div className="grid px-2 text-sm leading-tight group-data-[collapsible=icon]:hidden">
          <span className="truncate font-medium">{admin.name}</span>
          <span className="truncate text-xs text-muted-foreground">{admin.email}</span>
        </div>
        <SidebarMenuButton asChild tooltip={messages.members.changePassword}>
          <Link href="/password">
            <KeyRound aria-hidden="true" />
            <span>{messages.members.changePassword}</span>
          </Link>
        </SidebarMenuButton>
        <SidebarMenuButton tooltip={messages.common.logOut} onClick={logOut} disabled={isLeaving}>
          {isLeaving ? <Spinner /> : <LogOut aria-hidden="true" />}
          <span>{messages.common.logOut}</span>
        </SidebarMenuButton>
      </SidebarFooter>
    </Sidebar>
  );
}

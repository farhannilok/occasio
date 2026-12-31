"use client";

import type { Organization, Permission, StaffProfile } from "@occasio/contracts";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  Spinner,
  useSidebar,
} from "@occasio/ui";
import {
  CalendarDays,
  KeyRound,
  LayoutDashboard,
  LogOut,
  type LucideIcon,
  ScanLine,
  Settings,
  UserCog,
  Users,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { OrganizationLogo } from "@/components/organization-logo";
import { useLogOut } from "@/components/use-log-out";
import { chooseText } from "@/locale/choose-text";
import { useLocale } from "@/locale/locale-provider";
import { GUEST_LIST_PATH } from "./guest-list-path";

interface StaffSidebarProps {
  organization: Organization;
  staff: StaffProfile;
}

export function StaffSidebar({ organization, staff }: StaffSidebarProps) {
  const pathname = usePathname();
  const { locale, messages } = useLocale();
  const { setIsOpenOnMobile } = useSidebar();
  const { logOut, isLeaving } = useLogOut("/staff/logout");
  const shortName = chooseText(locale, organization.shortNameBn, organization.shortNameEn);

  const links: { href: string; label: string; icon: LucideIcon; needs?: Permission }[] = [
    {
      href: "/admin",
      label: messages.dashboard.title,
      icon: LayoutDashboard,
      needs: "registrations.view",
    },
    { href: "/admin/events", label: messages.home.events, icon: CalendarDays },
    {
      href: GUEST_LIST_PATH,
      label: messages.guestList.title,
      icon: Users,
      needs: "registrations.view",
    },
    {
      href: "/admin/gate",
      label: messages.gate.title,
      icon: ScanLine,
      needs: "tickets.check_in",
    },
    {
      href: "/admin/staff",
      label: messages.members.title,
      icon: UserCog,
      needs: "staff.manage",
    },
    {
      href: "/admin/settings",
      label: messages.settings.title,
      icon: Settings,
      needs: "organization.manage",
    },
  ];
  /** The page of one event or guest belongs to the list it was opened from. */
  const isActive = (href: string) =>
    pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));

  return (
    <Sidebar title={messages.staff.area}>
      <SidebarHeader>
        <SidebarMenuButton asChild isLarge tooltip={shortName}>
          <Link href="/admin" onClick={() => setIsOpenOnMobile(false)}>
            {organization.logoImageId ? (
              <OrganizationLogo organization={organization} className="size-8" />
            ) : (
              <span className="grid size-8 shrink-0 place-content-center rounded-lg bg-primary font-semibold text-primary-foreground">
                {readFirstLetter(shortName)}
              </span>
            )}
            <span className="grid leading-tight">
              <span className="truncate font-semibold">{shortName}</span>
              <span className="truncate text-xs text-muted-foreground">{messages.staff.area}</span>
            </span>
          </Link>
        </SidebarMenuButton>
      </SidebarHeader>

      <SidebarContent>
        <SidebarMenu>
          {links.map(({ href, label, icon: Icon, needs }) => {
            if (needs && !staff.permissions.includes(needs)) return null;
            return (
              <li key={href}>
                <SidebarMenuButton asChild tooltip={label} isActive={isActive(href)}>
                  <Link
                    href={href}
                    aria-current={isActive(href) ? "page" : undefined}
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
          <span className="truncate font-medium">{staff.name}</span>
          <span className="text-xs text-muted-foreground">{messages.roles[staff.role]}</span>
        </div>
        <SidebarMenuButton asChild tooltip={messages.members.changePassword}>
          <Link href="/admin/password">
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

/** Bangla letters can be made of several characters, so taking the first is not enough. */
function readFirstLetter(name: string): string {
  const [first] = new Intl.Segmenter("bn").segment(name);
  return first?.segment ?? "";
}

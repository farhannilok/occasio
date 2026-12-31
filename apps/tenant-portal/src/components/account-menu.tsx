"use client";

import type { GuestProfile } from "@occasio/contracts";
import { toLocaleDigits } from "@occasio/i18n";
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@occasio/ui";
import { CircleUser, LogOut, Ticket, UserPen } from "lucide-react";
import Link from "next/link";
import { useLocale } from "@/locale/locale-provider";
import { useLogOut } from "./use-log-out";

/** Everything that belongs to the guest, behind one button that fits on a phone. */
export function AccountMenu({ guest }: { guest: GuestProfile }) {
  const { locale, messages } = useLocale();
  const { logOut, isLeaving } = useLogOut("/guest/logout");
  const name = guest.name ?? toLocaleDigits(guest.phone, locale);

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="sm" isLoading={isLeaving}>
          <CircleUser aria-hidden="true" />
          <span className="sr-only">{messages.profile.menu}</span>
          <span className="hidden max-w-40 truncate sm:inline">{name}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-48">
        <DropdownMenuLabel className="max-w-64 truncate">{name}</DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/registrations">
            <Ticket aria-hidden="true" />
            {messages.registration.myTickets}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href="/profile">
            <UserPen aria-hidden="true" />
            {messages.profile.title}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={logOut}>
          <LogOut aria-hidden="true" />
          {messages.common.logOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

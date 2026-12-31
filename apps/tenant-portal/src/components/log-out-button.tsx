"use client";

import { Button } from "@occasio/ui";
import { LogOut } from "lucide-react";
import { useLocale } from "@/locale/locale-provider";
import { useLogOut } from "./use-log-out";

export function LogOutButton() {
  const { messages } = useLocale();
  const { logOut, isLeaving } = useLogOut("/guest/logout");

  return (
    <Button variant="outline" size="sm" onClick={logOut} isLoading={isLeaving}>
      <LogOut aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">{messages.common.logOut}</span>
    </Button>
  );
}

"use client";

import { Button } from "@occasio/ui";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { sendToApi } from "@/api/browser";
import { useLocale } from "@/locale/locale-provider";

/** Guests and staff log in separately, so each has its own way out. */
export function LogOutButton({ path }: { path: "/guest/logout" | "/staff/logout" }) {
  const router = useRouter();
  const { messages } = useLocale();
  const [isLeaving, startLeaving] = useTransition();

  const logOut = () =>
    startLeaving(async () => {
      await sendToApi(path);
      router.refresh();
    });

  return (
    <Button variant="outline" size="sm" onClick={logOut} disabled={isLeaving}>
      <LogOut aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">{messages.common.logOut}</span>
    </Button>
  );
}

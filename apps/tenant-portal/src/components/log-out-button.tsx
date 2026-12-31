"use client";

import { Button } from "@occasio/ui";
import { LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { sendToApi } from "@/api/browser";
import { useLocale } from "@/locale/locale-provider";

export function LogOutButton() {
  const router = useRouter();
  const { messages } = useLocale();
  const [isLeaving, startLeaving] = useTransition();

  const logOut = () =>
    startLeaving(async () => {
      await sendToApi("/guest/logout");
      router.refresh();
    });

  return (
    <Button variant="outline" size="small" onClick={logOut} disabled={isLeaving}>
      <LogOut aria-hidden="true" />
      <span className="sr-only sm:not-sr-only">{messages.common.logOut}</span>
    </Button>
  );
}

"use client";

import { Button } from "@occasio/ui";
import { Printer } from "lucide-react";
import { useLocale } from "@/locale/locale-provider";

export function PrintButton() {
  const { messages } = useLocale();
  return (
    <Button variant="outline" onClick={() => window.print()}>
      <Printer aria-hidden="true" />
      {messages.ticket.print}
    </Button>
  );
}

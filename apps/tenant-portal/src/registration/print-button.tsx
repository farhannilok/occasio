"use client";

import { Button } from "@occasio/ui";
import { useLocale } from "@occasio/web";
import { Printer } from "lucide-react";

export function PrintButton() {
  const { messages } = useLocale();
  return (
    <Button variant="outline" onClick={() => window.print()}>
      <Printer aria-hidden="true" />
      {messages.ticket.print}
    </Button>
  );
}

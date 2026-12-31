"use client";

import { fillMessage } from "@occasio/i18n";
import { Button, Card } from "@occasio/ui";
import { Check, Copy, KeyRound } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useLocale } from "../locale/locale-provider";

interface TemporaryPasswordPanelProps {
  name: string;
  password: string;
  /** The button to go on. */
  children: ReactNode;
}

/** The only place where this password can ever be read. */
export function TemporaryPasswordPanel({ name, password, children }: TemporaryPasswordPanelProps) {
  const texts = useLocale().messages.members;
  const [copyResult, setCopyResult] = useState<"copied" | "copyFailed" | null>(null);

  async function copy() {
    try {
      await navigator.clipboard.writeText(password);
      setCopyResult("copied");
    } catch {
      // Not allowed by the browser, or an address without https.
      setCopyResult("copyFailed");
    }
  }

  return (
    <Card className="grid grid-cols-1 gap-5">
      <h2 className="flex items-center gap-2 text-lg font-semibold">
        <KeyRound aria-hidden="true" className="size-5 text-primary" />
        {texts.temporaryPassword}
      </h2>
      <p className="rounded-xl bg-secondary p-4 text-center font-mono text-xl font-semibold tracking-wide text-secondary-foreground select-all">
        {password}
      </p>
      <p className="text-sm text-muted-foreground">
        {fillMessage(texts.temporaryPasswordHint, { name })}
      </p>
      <div className="flex flex-wrap items-center gap-2">
        {children}
        <Button variant="outline" onClick={copy}>
          {copyResult === "copied" ? <Check aria-hidden="true" /> : <Copy aria-hidden="true" />}
          {copyResult === "copied" ? texts.copied : texts.copy}
        </Button>
        {copyResult === "copyFailed" && (
          <p role="alert" className="text-sm text-destructive">
            {texts.copyFailed}
          </p>
        )}
      </div>
    </Card>
  );
}

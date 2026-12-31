"use client";

import { Button } from "@occasio/ui";
import { Check, Share2 } from "lucide-react";
import { useState } from "react";
import { useLocale } from "@/locale/locale-provider";

/** Opens the phone's own share menu. Where there is none, it copies the address. */
export function ShareButton({ title }: { title: string }) {
  const texts = useLocale().messages.eventImages;
  const [result, setResult] = useState<"linkCopied" | "shareFailed" | null>(null);

  async function share() {
    setResult(null);
    const url = window.location.origin + window.location.pathname;
    try {
      if (navigator.share) {
        await navigator.share({ title, url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setResult("linkCopied");
    } catch (error) {
      // Closing the share menu is a choice, not a problem.
      const isClosed = error instanceof DOMException && error.name === "AbortError";
      if (!isClosed) setResult("shareFailed");
    }
  }

  const isCopied = result === "linkCopied";
  return (
    <>
      <Button variant="outline" onClick={share}>
        {isCopied ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
        {isCopied ? texts.linkCopied : texts.share}
      </Button>
      {result === "shareFailed" && (
        <p role="alert" className="text-sm text-destructive">
          {texts.shareFailed}
        </p>
      )}
    </>
  );
}

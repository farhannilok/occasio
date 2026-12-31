"use client";

import { ticketCodeSchema } from "@occasio/contracts";
import { Button, TextField } from "@occasio/ui";
import { type FormEvent, useState } from "react";
import { useLocale } from "@/locale/locale-provider";

/** For a broken camera, a cracked screen or a bad print. */
export function CodeForm({ onFind }: { onFind: (code: string) => void }) {
  const texts = useLocale().messages.gate;
  const [isInvalid, setIsInvalid] = useState(false);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = ticketCodeSchema.safeParse(new FormData(event.currentTarget).get("code"));
    setIsInvalid(!code.success);
    if (code.success) onFind(code.data);
  }

  return (
    <form onSubmit={submit} noValidate className="grid grid-cols-1 gap-3">
      <TextField
        name="code"
        label={texts.code}
        hint={texts.codeHint}
        error={isInvalid ? texts.codeInvalid : undefined}
        placeholder="K7QM-3XRT-9PAD"
        maxLength={60}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
        className="font-mono uppercase"
      />
      <Button type="submit" variant="outline">
        {texts.find}
      </Button>
    </form>
  );
}

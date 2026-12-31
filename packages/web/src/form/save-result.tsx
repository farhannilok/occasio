"use client";

import { useLocale } from "../locale/locale-provider";

interface SaveResultProps {
  isSaved: boolean;
  errorMessage: string | undefined;
}

/** Tells whether the last save worked, also to people who use a screen reader. */
export function SaveResult({ isSaved, errorMessage }: SaveResultProps) {
  const { messages } = useLocale();
  if (errorMessage) {
    return (
      <p role="alert" className="text-sm text-destructive">
        {errorMessage}
      </p>
    );
  }
  return (
    <p role="status" className="text-sm text-primary empty:hidden">
      {isSaved && messages.staff.saved}
    </p>
  );
}

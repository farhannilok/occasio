"use client";

import { Button } from "@occasio/ui";
import { CircleAlert } from "lucide-react";
import { useLocale } from "@/locale/locale-provider";

/** Shown in place of a staff page that could not be built. The menu stays usable. */
export default function StaffErrorPage() {
  const { messages } = useLocale();
  return (
    <div role="alert" className="grid justify-items-center gap-4 py-16 text-center">
      <CircleAlert aria-hidden="true" className="size-10 stroke-1 text-destructive" />
      <p className="max-w-md text-balance">{messages.errors.INTERNAL_ERROR}</p>
      <Button onClick={() => window.location.reload()}>{messages.common.tryAgain}</Button>
    </div>
  );
}

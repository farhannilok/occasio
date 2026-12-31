"use client";

import type { GateTicket } from "@occasio/contracts";
import { UserRound } from "lucide-react";
import { useState } from "react";
import { GuestPhoto } from "@/guest/guest-photo";
import { useLocale } from "@/locale/locale-provider";

/** The guest's face to compare with, or the reason why there is none. */
export function TicketPhoto({ ticket }: { ticket: GateTicket }) {
  const texts = useLocale().messages.gate;
  const [hasFailed, setHasFailed] = useState(false);

  if (ticket.photoImageId && !hasFailed) {
    return (
      <GuestPhoto
        photoImageId={ticket.photoImageId}
        path={`/staff/gate/tickets/${ticket.id}/photo`}
        className="w-36 self-start rounded-xl border bg-muted"
        onError={() => setHasFailed(true)}
      />
    );
  }
  const reason = hasFailed
    ? texts.photoFailed
    : ticket.isForGuest
      ? texts.noPhoto
      : texts.broughtAlong;
  return (
    <div className="grid aspect-3/4 w-36 shrink-0 content-center justify-items-center gap-2 self-start rounded-xl border bg-muted p-3 text-center text-xs text-muted-foreground">
      <UserRound aria-hidden="true" className="size-10 stroke-1" />
      {reason}
    </div>
  );
}

"use client";

import type { ErrorCode, GateTicket } from "@occasio/contracts";
import { fillMessage, formatShortDate, formatTime } from "@occasio/i18n";
import { Button, classNames } from "@occasio/ui";
import { CircleCheck, Gift, TicketCheck as TicketIcon, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useApiError } from "@/api/use-api-error";
import { chooseText } from "@/locale/choose-text";
import { useLocale } from "@/locale/locale-provider";
import { describeGoodies } from "@/registration/describe-goodies";
import { confirmStep, findTicket, type GateStep, undoStep } from "./ask-gate";
import { TicketPhoto } from "./ticket-photo";
import { UndoButton } from "./undo-button";

const DONE_ELSEWHERE: ErrorCode[] = ["ALREADY_ENTERED", "GOODIES_ALREADY_GIVEN"];

interface TicketCheckProps {
  eventId: string;
  code: string;
  ticketAtFirst: GateTicket;
  onChanged: () => void;
  onNext: () => void;
}

/** Who the ticket belongs to, and the buttons to let them in and give their goodies. */
export function TicketCheck({ eventId, code, ticketAtFirst, onChanged, onNext }: TicketCheckProps) {
  const { locale, messages } = useLocale();
  const texts = messages.gate;
  const [ticket, setTicket] = useState(ticketAtFirst);
  // Stays the same while this ticket is on the screen. When the answer gets lost, pressing
  // the button again then repeats the first press instead of reporting a used ticket.
  const [attemptId] = useState(() => crypto.randomUUID());
  const [busyStep, setBusyStep] = useState<GateStep | null>(null);
  const [isEnteredHere, setIsEnteredHere] = useState(false);
  const [isLoggedOut, setIsLoggedOut] = useState(false);
  const apiError = useApiError();

  async function change(step: GateStep, isUndo = false) {
    apiError.show(null);
    setBusyStep(step);
    const result = isUndo
      ? await undoStep(ticket.id, step)
      : await confirmStep(ticket.id, step, attemptId);
    if (result.error) {
      apiError.show(result.error);
      setIsLoggedOut(result.error.code === "UNAUTHENTICATED");
      if (DONE_ELSEWHERE.includes(result.error.code)) {
        // Another gate was faster. The new state tells who it was and when.
        const latest = await findTicket(eventId, code);
        if (!latest.error) setTicket(latest.ticket);
      }
    } else {
      setTicket(result.ticket);
      if (step === "entry") setIsEnteredHere(!isUndo);
      onChanged();
    }
    setBusyStep(null);
  }

  const describeDone = ({ at, by }: NonNullable<GateTicket["entered"]>) => {
    const time = new Date(at);
    return fillMessage(texts.doneBy, {
      time: `${formatShortDate(time, locale)}, ${formatTime(time, locale)}`,
      name: by,
    });
  };

  const { entered, goodiesGiven } = ticket;
  const goodies = describeGoodies(ticket, locale);
  const isUsed = entered !== null && !isEnteredHere;
  const status = !entered ? texts.notEntered : isUsed ? texts.alreadyEntered : texts.justEntered;
  const StatusIcon = !entered ? TicketIcon : isUsed ? TriangleAlert : CircleCheck;

  return (
    <div className="grid grid-cols-1 gap-5">
      <div
        role="status"
        className={classNames(
          "flex items-center gap-3 rounded-xl p-4",
          isUsed && "bg-destructive/10 text-destructive",
          !entered && "bg-secondary text-secondary-foreground",
          entered && !isUsed && "bg-primary text-primary-foreground",
        )}
      >
        <StatusIcon aria-hidden="true" className="size-8 shrink-0" />
        <div>
          <p className="text-lg font-semibold">{status}</p>
          {entered && <p className="text-sm">{describeDone(entered)}</p>}
        </div>
      </div>

      <div className="flex gap-4">
        <TicketPhoto ticket={ticket} />
        <div className="min-w-0">
          <h2 className="text-xl font-semibold wrap-anywhere">{ticket.attendeeName}</h2>
          <p className="text-muted-foreground">
            {chooseText(locale, ticket.ticketType.nameBn, ticket.ticketType.nameEn)}
          </p>
          <p className="mt-1 font-mono text-sm text-muted-foreground">{code}</p>
        </div>
      </div>

      {goodies && (
        <div className="flex gap-3 rounded-xl border p-4">
          <Gift aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-muted-foreground" />
          <div className="grid min-w-0 gap-1">
            <p className="font-medium wrap-anywhere">{goodies}</p>
            {goodiesGiven && (
              <p className="text-sm text-muted-foreground">
                {texts.goodiesGiven}: {describeDone(goodiesGiven)}
              </p>
            )}
          </div>
        </div>
      )}

      {apiError.message && (
        <p role="alert" className="text-sm text-destructive">
          {apiError.message}{" "}
          {isLoggedOut && (
            <Link href="/admin/login" className="font-medium underline">
              {messages.common.logIn}
            </Link>
          )}
        </p>
      )}

      <div className="grid gap-2">
        {!entered && (
          <Button
            onClick={() => change("entry")}
            isLoading={busyStep === "entry"}
            disabled={busyStep !== null || apiError.isWaiting}
          >
            {texts.letIn}
          </Button>
        )}
        {goodies && !goodiesGiven && (
          <Button
            variant="secondary"
            onClick={() => change("goodies")}
            isLoading={busyStep === "goodies"}
            disabled={busyStep !== null || apiError.isWaiting}
          >
            {texts.giveGoodies}
          </Button>
        )}
        <Button
          variant={entered ? "default" : "outline"}
          onClick={onNext}
          disabled={busyStep !== null}
        >
          {texts.next}
        </Button>
      </div>

      {(entered || goodiesGiven) && (
        <div className="flex flex-wrap justify-center gap-2">
          {entered && (
            <UndoButton
              label={texts.undoEntry}
              title={texts.undoEntryTitle}
              description={texts.undoEntryDescription}
              isDisabled={busyStep !== null}
              onUndo={() => change("entry", true)}
            />
          )}
          {goodiesGiven && (
            <UndoButton
              label={texts.undoGoodies}
              title={texts.undoGoodiesTitle}
              description={texts.undoGoodiesDescription}
              isDisabled={busyStep !== null}
              onUndo={() => change("goodies", true)}
            />
          )}
        </div>
      )}
    </div>
  );
}

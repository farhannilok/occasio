"use client";

import type { EventWithTickets } from "@occasio/contracts";
import { fromDateTimeInput, toDateTimeInput } from "@occasio/i18n";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
  Card,
  TextField,
} from "@occasio/ui";
import { type FormEvent, useState } from "react";
import { RegistrationCountdown } from "@/event/registration-countdown";
import { useLocale } from "@/locale/locale-provider";
import { SaveResult } from "./save-result";
import { useSave } from "./use-save";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

/** Extend registration, set an exact time, or close it now. */
export function DeadlinePanel({ event }: { event: EventWithTickets }) {
  const { messages } = useLocale();
  const texts = messages.staff;
  const { save, isSaving, isSaved, errorMessage } = useSave();

  const [isTooLate, setIsTooLate] = useState(false);

  const closesAt = Date.parse(event.registrationClosesAt);
  const serverNow = Date.parse(event.serverNow);
  const isOpen = closesAt > serverNow;

  function setDeadline(newDeadline: string | null) {
    const isAfterEvent = newDeadline !== null && Date.parse(newDeadline) > Date.parse(event.endsAt);
    setIsTooLate(isAfterEvent);
    if (isAfterEvent) return;
    save("PUT", `/staff/events/${event.id}/registration-deadline`, { closesAt: newDeadline });
  }

  // Once registration has closed, one more hour means an hour from now.
  const extendBy = (milliseconds: number) =>
    setDeadline(new Date(Math.max(closesAt, serverNow) + milliseconds).toISOString());

  function submit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    const typed = new FormData(submitEvent.currentTarget).get("closesAt");
    if (typed) setDeadline(fromDateTimeInput(String(typed)));
  }

  return (
    <Card className="grid gap-4">
      <h2 className="text-lg font-semibold">
        {isOpen ? messages.event.closesIn : messages.event.registrationClosed}
      </h2>
      {isOpen && (
        <RegistrationCountdown closesAt={event.registrationClosesAt} serverNow={event.serverNow} />
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => extendBy(HOUR)} disabled={isSaving}>
          {texts.extendHour}
        </Button>
        <Button variant="secondary" onClick={() => extendBy(DAY)} disabled={isSaving}>
          {texts.extendDay}
        </Button>
      </div>
      <form
        // Shows the new time after a change made with the buttons above.
        key={event.registrationClosesAt}
        onSubmit={submit}
        className="grid gap-3"
      >
        <TextField
          name="closesAt"
          type="datetime-local"
          label={messages.event.lastMoment}
          hint={texts.deadlineHint}
          error={isTooLate ? texts.deadlineInvalid : undefined}
          defaultValue={toDateTimeInput(new Date(closesAt))}
        />
        <Button type="submit" variant="outline" disabled={isSaving}>
          {texts.setDeadline}
        </Button>
      </form>
      {isOpen && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" disabled={isSaving}>
              {texts.closeNow}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogTitle>{texts.closeNowTitle}</AlertDialogTitle>
            <AlertDialogDescription>{texts.closeNowDescription}</AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogCancel>{messages.common.cancel}</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => setDeadline(null)}>
                {texts.closeNow}
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      )}
      <SaveResult isSaved={isSaved} errorMessage={errorMessage} />
    </Card>
  );
}

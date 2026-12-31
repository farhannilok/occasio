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
} from "@occasio/ui";
import { type FormEvent, useState } from "react";
import { DateTimeField } from "@/components/date-time-field";
import { RegistrationCountdown } from "@/event/registration-countdown";
import { SaveResult } from "@/form/save-result";
import { useSave } from "@/form/use-save";
import { useLocale } from "@/locale/locale-provider";

const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

type Action = "hour" | "day" | "exact" | "close";

/** Extend registration, set an exact time, or close it now. */
export function DeadlinePanel({ event }: { event: EventWithTickets }) {
  const { messages } = useLocale();
  const texts = messages.staff;
  const { save, isSaving, isSaved, errorMessage } = useSave();

  const [pressed, setPressed] = useState<Action>();
  const [isTooLate, setIsTooLate] = useState(false);

  const closesAt = Date.parse(event.registrationClosesAt);
  const serverNow = Date.parse(event.serverNow);
  const isOpen = closesAt > serverNow;

  function setDeadline(action: Action, newDeadline: string | null) {
    setPressed(action);
    const isAfterEvent = newDeadline !== null && Date.parse(newDeadline) > Date.parse(event.endsAt);
    setIsTooLate(isAfterEvent);
    if (isAfterEvent) return;
    save("PUT", `/staff/events/${event.id}/registration-deadline`, { closesAt: newDeadline });
  }

  // Once registration has closed, one more hour means an hour from now.
  const extendBy = (action: Action, milliseconds: number) =>
    setDeadline(action, new Date(Math.max(closesAt, serverNow) + milliseconds).toISOString());

  /** Every button waits, but only the pressed one shows the spinner. */
  const describe = (action: Action) => ({
    disabled: isSaving,
    isLoading: isSaving && pressed === action,
  });

  function submit(submitEvent: FormEvent<HTMLFormElement>) {
    submitEvent.preventDefault();
    const typed = new FormData(submitEvent.currentTarget).get("closesAt");
    if (typed) setDeadline("exact", fromDateTimeInput(String(typed)));
  }

  return (
    <Card className="grid grid-cols-1 gap-4">
      <h2 className="text-lg font-semibold">
        {isOpen ? messages.event.closesIn : messages.event.registrationClosed}
      </h2>
      {isOpen && (
        <RegistrationCountdown closesAt={event.registrationClosesAt} serverNow={event.serverNow} />
      )}
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => extendBy("hour", HOUR)} {...describe("hour")}>
          {texts.extendHour}
        </Button>
        <Button variant="secondary" onClick={() => extendBy("day", DAY)} {...describe("day")}>
          {texts.extendDay}
        </Button>
      </div>
      <form
        // Shows the new time after a change made with the buttons above.
        key={event.registrationClosesAt}
        onSubmit={submit}
        className="grid grid-cols-1 gap-3"
      >
        <DateTimeField
          name="closesAt"
          label={messages.event.lastMoment}
          hint={texts.deadlineHint}
          error={isTooLate ? texts.deadlineInvalid : undefined}
          defaultValue={toDateTimeInput(new Date(closesAt))}
        />
        <Button type="submit" variant="outline" {...describe("exact")}>
          {texts.setDeadline}
        </Button>
      </form>
      {isOpen && (
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="destructive" {...describe("close")}>
              {texts.closeNow}
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogTitle>{texts.closeNowTitle}</AlertDialogTitle>
            <AlertDialogDescription>{texts.closeNowDescription}</AlertDialogDescription>
            <AlertDialogFooter>
              <AlertDialogCancel>{messages.common.cancel}</AlertDialogCancel>
              <AlertDialogAction variant="destructive" onClick={() => setDeadline("close", null)}>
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

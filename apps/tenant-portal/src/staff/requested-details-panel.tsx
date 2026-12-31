"use client";

import {
  type Event,
  type RequestedDetail,
  requestedDetailsSchema,
  requestLevelSchema,
} from "@occasio/contracts";
import {
  Button,
  Card,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@occasio/ui";
import { type FormEvent, useState } from "react";
import { SaveResult } from "@/form/save-result";
import { useSave } from "@/form/use-save";
import { useLocale } from "@/locale/locale-provider";

/** Lets staff decide what this event asks its guests. Family members are never asked. */
export function RequestedDetailsPanel({ event }: { event: Event }) {
  const { messages } = useLocale();
  const texts = messages.requestedDetails;
  const [requested, setRequested] = useState(event.requestedDetails);
  const { save, isSaving, isSaved, errorMessage } = useSave();

  function choose(detail: RequestedDetail, level: string) {
    setRequested({ ...requested, [detail]: requestLevelSchema.parse(level) });
  }

  function submit(submitEvent: FormEvent) {
    submitEvent.preventDefault();
    save("PUT", `/staff/events/${event.id}/requested-details`, requested);
  }

  return (
    <Card>
      <form onSubmit={submit} className="grid grid-cols-1 gap-4">
        <div className="grid gap-1">
          <h2 className="text-lg font-semibold">{texts.title}</h2>
          <p className="text-sm text-muted-foreground">{texts.introduction}</p>
        </div>
        {requestedDetailsSchema.keyof().options.map((detail) => (
          <div key={detail} className="flex items-center justify-between gap-3">
            <span className="font-medium">{texts.details[detail]}</span>
            <Select value={requested[detail]} onValueChange={(level) => choose(detail, level)}>
              <SelectTrigger aria-label={texts.details[detail]} className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {requestLevelSchema.options.map((level) => (
                  <SelectItem key={level} value={level}>
                    {texts.levels[level]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-4">
          <Button type="submit" isLoading={isSaving}>
            {messages.common.save}
          </Button>
          <SaveResult isSaved={isSaved} errorMessage={errorMessage} />
        </div>
      </form>
    </Card>
  );
}

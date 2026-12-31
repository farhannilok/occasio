"use client";

import {
  formatHour,
  formatShortDate,
  formatTime,
  fromDateTimeInput,
  toLocaleDigits,
} from "@occasio/i18n";
import {
  Button,
  Calendar,
  classNames,
  Field,
  type FieldTexts,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@occasio/ui";
import { CalendarDays } from "lucide-react";
import { useState } from "react";
import { useLocale } from "@/locale/locale-provider";

const HOURS = Array.from({ length: 24 }, (_, hour) => twoDigits(hour));
const MINUTES = Array.from({ length: 60 }, (_, minute) => twoDigits(minute));

interface DateTimeFieldProps extends FieldTexts {
  name: string;
  /** Dhaka time, as made by toDateTimeInput: "2027-01-20T17:30". */
  defaultValue?: string;
}

/** One button that opens a calendar with the time below it. The form receives one text. */
export function DateTimeField({ name, defaultValue = "", ...texts }: DateTimeFieldProps) {
  const { locale, messages } = useLocale();
  const [defaultDay = "", defaultTime = "10:00"] = defaultValue.split("T");
  const [defaultHour = "", defaultMinute = ""] = defaultTime.split(":");
  const [day, setDay] = useState(defaultDay);
  const [hour, setHour] = useState(defaultHour);
  const [minute, setMinute] = useState(defaultMinute);
  const [isOpen, setIsOpen] = useState(false);

  // Empty until a day is chosen, so a time nobody picked is never saved.
  const value = day && `${day}T${hour}:${minute}`;
  const chosen = value && new Date(fromDateTimeInput(value));
  const text = chosen
    ? `${formatShortDate(chosen, locale)}, ${formatTime(chosen, locale)}`
    : messages.dateTime.choose;

  return (
    <Field {...texts}>
      {(control) => (
        <Popover open={isOpen} onOpenChange={setIsOpen}>
          <input type="hidden" name={name} value={value} />
          <PopoverTrigger asChild>
            <Button
              {...control}
              type="button"
              variant="outline"
              aria-label={`${texts.label}: ${text}`}
              className={classNames(
                "w-full min-w-0 justify-start border-input bg-card font-normal",
                !chosen && "text-muted-foreground",
              )}
            >
              <CalendarDays aria-hidden="true" />
              <span className="truncate">{text}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent align="start" className="w-auto p-0">
            <Calendar
              language={locale}
              selected={day ? toCalendarDay(day) : undefined}
              onSelect={(newDay) => setDay(fromCalendarDay(newDay))}
            />
            <div className="flex gap-2 border-t p-3">
              <Select value={hour} onValueChange={setHour}>
                <SelectTrigger aria-label={messages.dateTime.hour} className="flex-1">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {HOURS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {formatHour(Number(option), locale)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select value={minute} onValueChange={setMinute}>
                <SelectTrigger aria-label={messages.dateTime.minute}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {MINUTES.map((option) => (
                    <SelectItem key={option} value={option}>
                      {toLocaleDigits(option, locale)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button type="button" onClick={() => setIsOpen(false)}>
                {messages.dateTime.done}
              </Button>
            </div>
          </PopoverContent>
        </Popover>
      )}
    </Field>
  );
}

function twoDigits(value: number): string {
  return String(value).padStart(2, "0");
}

// The calendar thinks in days of the device's own time zone. These two only carry the
// year, month and day across, so a device abroad still shows and returns the same day.

function toCalendarDay(day: string): Date {
  const [year = 0, month = 1, date = 1] = day.split("-").map(Number);
  return new Date(year, month - 1, date);
}

function fromCalendarDay(date: Date): string {
  return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`;
}

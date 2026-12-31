"use client";

import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react";
import { DayPicker } from "react-day-picker";
import { bn } from "react-day-picker/locale/bn";
import { enUS } from "react-day-picker/locale/en-US";
import { classNames } from "../class-names";
import { buttonVariants } from "./button";

interface CalendarProps {
  language: "bn" | "en";
  selected: Date | undefined;
  onSelect: (day: Date) => void;
}

const DAY_SIZE = "size-8";
const arrowButton = classNames(buttonVariants({ variant: "ghost" }), DAY_SIZE, "z-10 p-0");

/**
 * The shadcn/ui calendar (https://ui.shadcn.com/docs/components/calendar) for choosing one
 * day, with Bangla names and digits.
 */
export function Calendar({ language, selected, onSelect }: CalendarProps) {
  return (
    <DayPicker
      mode="single"
      required
      autoFocus
      showOutsideDays
      selected={selected}
      defaultMonth={selected}
      onSelect={onSelect}
      locale={language === "bn" ? bn : enUS}
      numerals={language === "bn" ? "beng" : "latn"}
      className="mx-auto w-fit p-3"
      classNames={{
        months: "relative",
        month: "grid gap-4",
        nav: "absolute inset-x-0 top-0 flex justify-between",
        button_previous: arrowButton,
        button_next: arrowButton,
        month_caption: "flex h-8 items-center justify-center text-sm font-medium",
        month_grid: "border-collapse",
        weekdays: "flex",
        weekday: "w-9 text-[0.8rem] font-normal text-muted-foreground",
        week: "mt-1 flex",
        day: "group/day grid w-9 place-content-center",
        day_button: classNames(
          buttonVariants({ variant: "ghost" }),
          DAY_SIZE,
          "p-0 font-normal group-data-[outside=true]/day:text-muted-foreground group-data-[today=true]/day:bg-accent group-data-[selected=true]/day:bg-primary group-data-[selected=true]/day:text-primary-foreground",
        ),
      }}
      components={{
        Chevron: ({ orientation }) =>
          orientation === "left" ? <ChevronLeftIcon /> : <ChevronRightIcon />,
      }}
    />
  );
}

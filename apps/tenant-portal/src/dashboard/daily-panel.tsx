"use client";

import {
  fillMessage,
  formatDayAndMonth,
  formatNumber,
  formatShortDate,
  formatTaka,
} from "@occasio/i18n";
import {
  Card,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  ToggleGroup,
  ToggleGroupItem,
} from "@occasio/ui";
import { TrendChart, type TrendPoint } from "@occasio/ui/trend-chart";
import { ChartColumn, Inbox, Table as TableIcon } from "lucide-react";
import { useState } from "react";
import { useLocale } from "@/locale/locale-provider";

/** Noon is the same day everywhere near Bangladesh. */
const toDate = (day: string) => new Date(`${day}T12:00:00+06:00`);

interface DailyPanelProps {
  measure: "people" | "income";
  points: TrendPoint[];
}

/** The figures of each day, as a chart or as a table with the same numbers. */
export function DailyPanel({ measure, points }: DailyPanelProps) {
  const { locale, messages } = useLocale();
  const texts = messages.dashboard;
  const [view, setView] = useState("chart");
  const isEmpty = points.every(({ value }) => value === 0);

  const title = measure === "income" ? texts.incomePerDay : texts.peoplePerDay;
  const format = measure === "income" ? formatTaka : formatNumber;
  const formatValue = (value: number) => format(value, locale);
  const formatDay = (day: string) => formatShortDate(toDate(day), locale);
  const period = fillMessage(texts.lastDays, {
    from: formatDay(points[0]?.day ?? ""),
    to: formatDay(points.at(-1)?.day ?? ""),
  });

  return (
    <Card className="grid min-w-0 grid-cols-1 content-start gap-5">
      <div className="flex items-start justify-between gap-3">
        <div className="grid gap-1">
          <h2 className="text-lg font-semibold">{title}</h2>
          <p className="text-sm text-muted-foreground">{period}</p>
        </div>
        {!isEmpty && (
          <ToggleGroup
            type="single"
            value={view}
            // Pressing the active button again would leave nothing chosen.
            onValueChange={(chosen) => chosen && setView(chosen)}
            aria-label={messages.staff.view}
          >
            <ToggleGroupItem value="chart" aria-label={texts.chartView} title={texts.chartView}>
              <ChartColumn aria-hidden="true" />
            </ToggleGroupItem>
            <ToggleGroupItem value="table" aria-label={texts.tableView} title={texts.tableView}>
              <TableIcon aria-hidden="true" />
            </ToggleGroupItem>
          </ToggleGroup>
        )}
      </div>
      {isEmpty && (
        <div className="grid h-64 place-content-center justify-items-center gap-3 text-muted-foreground">
          <Inbox aria-hidden="true" className="size-10 stroke-1" />
          <p className="text-sm">{texts.nothingInPeriod}</p>
        </div>
      )}
      {!isEmpty && view === "chart" && (
        <TrendChart
          points={points}
          shape={measure === "income" ? "area" : "columns"}
          label={title}
          formatDay={formatDay}
          formatTick={(day) => formatDayAndMonth(toDate(day), locale)}
          formatValue={formatValue}
        />
      )}
      {!isEmpty && view === "table" && (
        <div className="h-64 overflow-y-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{texts.day}</TableHead>
                <TableHead className="text-right">{title}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {points.toReversed().map(({ day, value }) => (
                <TableRow key={day}>
                  <TableCell>{formatDay(day)}</TableCell>
                  <TableCell className="text-right tabular-nums">{formatValue(value)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </Card>
  );
}

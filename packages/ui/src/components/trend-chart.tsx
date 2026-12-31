"use client";

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  type TooltipContentProps,
  XAxis,
  YAxis,
} from "recharts";

export interface TrendPoint {
  /** The day, such as "2027-01-20". */
  day: string;
  value: number;
}

interface TrendChartProps {
  points: TrendPoint[];
  /** Columns suit counts, and an area suits amounts. */
  shape: "columns" | "area";
  /** Read aloud by screen readers. */
  label: string;
  formatDay: (day: string) => string;
  /** A shorter day for the axis. */
  formatTick: (day: string) => string;
  formatValue: (value: number) => string;
}

const COLOUR = "var(--primary)";
const AXIS = { tickLine: false, axisLine: false, tick: { fill: "var(--muted-foreground)" } };

/**
 * One measure over time, drawn with Recharts like the shadcn/ui charts
 * (https://ui.shadcn.com/docs/components/chart). It follows the portal's colours.
 */
export function TrendChart({
  points,
  shape,
  label,
  formatDay,
  formatTick,
  formatValue,
}: TrendChartProps) {
  const shared = { data: points, margin: { top: 8, right: 8, bottom: 0, left: 0 }, title: label };
  const furniture = [
    <CartesianGrid key="grid" vertical={false} stroke="var(--border)" />,
    <XAxis
      key="days"
      {...AXIS}
      dataKey="day"
      tickFormatter={formatTick}
      tickMargin={8}
      minTickGap={28}
    />,
    <YAxis
      key="values"
      {...AXIS}
      width="auto"
      tickFormatter={formatValue}
      tickCount={4}
      allowDecimals={false}
    />,
    <Tooltip
      key="tooltip"
      cursor={shape === "columns" ? { fill: "var(--muted)" } : { stroke: "var(--input)" }}
      content={(props) => <Details {...props} formatDay={formatDay} formatValue={formatValue} />}
    />,
  ];

  return (
    <div className="h-64 w-full text-xs [&_.recharts-surface]:outline-none">
      <ResponsiveContainer>
        {shape === "columns" ? (
          <BarChart {...shared}>
            {furniture}
            <Bar dataKey="value" fill={COLOUR} radius={[4, 4, 0, 0]} maxBarSize={24} />
          </BarChart>
        ) : (
          <AreaChart {...shared}>
            {furniture}
            <Area
              dataKey="value"
              stroke={COLOUR}
              strokeWidth={2}
              fill={COLOUR}
              fillOpacity={0.1}
              activeDot={{ r: 5, stroke: "var(--card)", strokeWidth: 2 }}
            />
          </AreaChart>
        )}
      </ResponsiveContainer>
    </div>
  );
}

function Details({
  active,
  payload,
  label,
  formatDay,
  formatValue,
}: TooltipContentProps & Pick<TrendChartProps, "formatDay" | "formatValue">) {
  const value = payload[0]?.value;
  if (!active || value === undefined) return null;
  return (
    <div className="rounded-lg border bg-card px-3 py-2 text-card-foreground shadow-lg">
      <p className="text-muted-foreground">{formatDay(String(label))}</p>
      <p className="text-sm font-semibold">{formatValue(Number(value))}</p>
    </div>
  );
}

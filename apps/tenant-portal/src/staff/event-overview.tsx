"use client";

import { ToggleGroup, ToggleGroupItem } from "@occasio/ui";
import { LayoutGrid, List } from "lucide-react";
import { type ReactNode, useState } from "react";
import { useLocale } from "@/locale/locale-provider";
import { EVENT_VIEW_COOKIE_NAME, type EventView, eventViewSchema } from "./event-view";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

interface EventOverviewProps {
  viewAtFirst: EventView;
  title: string;
  /** Shown next to the view buttons, such as the button for a new event. */
  action?: ReactNode;
  list: ReactNode;
  grid: ReactNode;
}

/** Switches between the two views at once, and remembers the choice on this device. */
export function EventOverview({ viewAtFirst, title, action, list, grid }: EventOverviewProps) {
  const { messages } = useLocale();
  const texts = messages.staff;
  const [view, setView] = useState(viewAtFirst);

  function choose(value: string) {
    // Pressing the active button again would leave nothing chosen.
    if (value === "") return;
    const chosen = eventViewSchema.parse(value);
    setView(chosen);
    // biome-ignore lint/suspicious/noDocumentCookie: the newer way does not work in every browser yet
    document.cookie = `${EVENT_VIEW_COOKIE_NAME}=${chosen}; path=/admin; max-age=${ONE_YEAR_SECONDS}; samesite=lax`;
  }

  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="mr-auto text-2xl font-semibold">{title}</h1>
        <ToggleGroup type="single" value={view} onValueChange={choose} aria-label={texts.view}>
          <ToggleGroupItem value="list" aria-label={texts.listView} title={texts.listView}>
            <List aria-hidden="true" />
          </ToggleGroupItem>
          <ToggleGroupItem value="grid" aria-label={texts.gridView} title={texts.gridView}>
            <LayoutGrid aria-hidden="true" />
          </ToggleGroupItem>
        </ToggleGroup>
        {action}
      </div>
      {view === "list" ? list : grid}
    </div>
  );
}

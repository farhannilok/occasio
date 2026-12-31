import { Card } from "@occasio/ui";

export interface BarListItem {
  key: string;
  name: string;
  /** From 0 to 1. */
  share: number;
  value: string;
}

interface BarListProps {
  title: string;
  items: BarListItem[];
  /** Said when there are no items. */
  emptyText: string;
}

/** Compares a few things by the length of their bars. Every value is written as well. */
export function BarList({ title, items, emptyText }: BarListProps) {
  return (
    <Card className="grid content-start gap-4">
      <h2 className="text-lg font-semibold">{title}</h2>
      {items.length === 0 && <p className="text-sm text-muted-foreground">{emptyText}</p>}
      <ul className="grid gap-4">
        {items.map(({ key, name, share, value }) => (
          <li key={key} className="grid gap-1.5">
            <div className="flex justify-between gap-3 text-sm">
              <span className="min-w-0 wrap-anywhere">{name}</span>
              <span className="shrink-0 font-medium">{value}</span>
            </div>
            <div aria-hidden="true" className="h-2 overflow-hidden rounded-full bg-primary/15">
              <div
                className="h-full rounded-full bg-primary"
                style={{ width: `${Math.min(share, 1) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

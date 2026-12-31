import type { GuestListQuery, GuestListSort } from "@occasio/contracts";
import { classNames, TableHead } from "@occasio/ui";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import Link from "next/link";
import { guestListPathFor } from "./guest-list-path";

const ICONS = { asc: ArrowUp, desc: ArrowDown };
const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

interface SortableHeadProps {
  sort: GuestListSort;
  label: string;
  query: GuestListQuery;
  className?: string;
}

/** A column title that sorts the list. Pressing it again turns the order around. */
export function SortableHead({ sort, label, query, className }: SortableHeadProps) {
  const isChosen = query.sort === sort;
  // Names start at the first letter. Numbers and dates start at the largest.
  const firstDirection = sort === "name" ? "asc" : "desc";
  const oppositeDirection = query.direction === "asc" ? "desc" : "asc";
  const direction = isChosen ? oppositeDirection : firstDirection;
  const Icon = isChosen ? ICONS[query.direction] : ArrowUpDown;

  return (
    <TableHead aria-sort={isChosen ? ARIA_SORT[query.direction] : undefined} className={className}>
      <Link
        href={guestListPathFor({ ...query, sort, direction, page: 1 })}
        className={classNames(
          "inline-flex items-center gap-1.5 hover:text-foreground",
          isChosen && "text-foreground",
        )}
      >
        {label}
        <Icon aria-hidden="true" className={classNames("size-3.5", !isChosen && "opacity-50")} />
      </Link>
    </TableHead>
  );
}

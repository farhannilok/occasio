import { classNames, TableHead } from "@occasio/ui";
import { ArrowDown, ArrowUp, ArrowUpDown } from "lucide-react";
import Link from "next/link";

const ICONS = { asc: ArrowUp, desc: ArrowDown };
const ARIA_SORT = { asc: "ascending", desc: "descending" } as const;

interface SortableHeadProps {
  label: string;
  /** Leave out when the list is sorted by another column. */
  direction?: "asc" | "desc";
  /** The same page, sorted by this column or the other way around. */
  href: string;
  className?: string;
}

/** A column title that sorts the list. */
export function SortableHead({ label, direction, href, className }: SortableHeadProps) {
  const Icon = direction ? ICONS[direction] : ArrowUpDown;
  return (
    <TableHead aria-sort={direction && ARIA_SORT[direction]} className={className}>
      <Link
        href={href}
        className={classNames(
          "inline-flex items-center gap-1.5 hover:text-foreground",
          direction && "text-foreground",
        )}
      >
        {label}
        <Icon aria-hidden="true" className={classNames("size-3.5", !direction && "opacity-50")} />
      </Link>
    </TableHead>
  );
}

import { Card } from "@occasio/ui";
import type { LucideIcon } from "lucide-react";
import Link from "next/link";

interface FigureProps {
  label: string;
  value: string;
  icon: LucideIcon;
  /** The list of what was counted. */
  href: string;
}

/** One important number. Pressing it opens the list behind it. */
export function Figure({ label, value, icon: Icon, href }: FigureProps) {
  return (
    <Card className="relative flex items-start justify-between gap-3 p-5 transition-colors hover:bg-accent sm:p-5">
      <div className="min-w-0">
        <Link href={href} className="text-sm text-muted-foreground after:absolute after:inset-0">
          {label}
        </Link>
        <p className="mt-1 text-2xl font-semibold wrap-anywhere">{value}</p>
      </div>
      <span className="grid size-9 shrink-0 place-content-center rounded-lg bg-secondary text-primary">
        <Icon aria-hidden="true" className="size-4.5" />
      </span>
    </Card>
  );
}

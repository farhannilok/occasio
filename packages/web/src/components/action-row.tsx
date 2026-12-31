import type { ReactNode } from "react";

/** A button beside a sentence that says what it does. */
export function ActionRow({ hint, children }: { hint: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
      <p className="min-w-0 flex-1 basis-56 text-sm text-muted-foreground">{hint}</p>
      {children}
    </div>
  );
}

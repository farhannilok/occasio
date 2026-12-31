import { LogoMark } from "@occasio/ui";
import type { ReactNode } from "react";

/** A whole page with a single message, for when there is nothing else to show. */
export function MessagePage({ message, children }: { message: string; children?: ReactNode }) {
  return (
    <main className="grid min-h-dvh place-content-center justify-items-center gap-6 p-6 text-center">
      <LogoMark className="size-16" />
      <h1 className="max-w-md text-xl font-medium text-balance">{message}</h1>
      {children}
    </main>
  );
}

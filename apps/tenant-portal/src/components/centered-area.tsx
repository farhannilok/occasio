import type { ReactNode } from "react";

/** Puts one small card in the middle of the page. The layout looks for "data-centered". */
export function CenteredArea({ children }: { children: ReactNode }) {
  return (
    <div data-centered className="w-full max-w-md">
      {children}
    </div>
  );
}

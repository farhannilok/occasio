"use client";

import type { ReactNode } from "react";
import { useLocale } from "../locale/locale-provider";

interface LoadingAreaProps {
  className?: string;
  /** Skeletons in the shape of what is coming, so nothing jumps when it arrives. */
  children: ReactNode;
}

/** Tells people who use a screen reader what the grey shapes tell everyone else. */
export function LoadingArea({ className, children }: LoadingAreaProps) {
  const { messages } = useLocale();
  return (
    <div role="status">
      <span className="sr-only">{messages.common.loading}</span>
      <div aria-hidden="true" className={className}>
        {children}
      </div>
    </div>
  );
}

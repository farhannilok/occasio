"use client";

import type { ApiError } from "@occasio/contracts";
import { fillMessage, formatDuration } from "@occasio/i18n";
import { useState } from "react";
import { useCountdown } from "../form/use-countdown";
import { useLocale } from "../locale/locale-provider";

/** Turns an API error into text, with a running clock when the visitor has to wait. */
export function useApiError() {
  const { locale, messages } = useLocale();
  const [error, setError] = useState<ApiError | null>(null);
  const { secondsLeft, start } = useCountdown();

  const mustWait = error?.retryAfterSeconds !== undefined;
  const isWaiting = mustWait && secondsLeft > 0;
  // Once the wait is over, the message has nothing left to say.
  const isVisible = error !== null && (!mustWait || isWaiting);

  return {
    isWaiting,
    message: isVisible
      ? fillMessage(messages.errors[error.code], { time: formatDuration(secondsLeft, locale) })
      : undefined,
    show(newError: ApiError | null) {
      setError(newError);
      start(newError?.retryAfterSeconds ?? 0);
    },
  };
}

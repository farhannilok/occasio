"use client";

import { useCallback, useEffect, useState } from "react";

/**
 * Counts whole seconds down to zero. This is only for show: the server keeps the real
 * time, so changing the clock or reloading the page gains nobody anything.
 */
export function useCountdown(initialSeconds = 0) {
  const [secondsLeft, setSecondsLeft] = useState(initialSeconds);
  const [endsAt, setEndsAt] = useState(() => Date.now() + initialSeconds * 1000);

  useEffect(() => {
    // Measured from the end time, because phones pause timers while the screen is off.
    const update = () => setSecondsLeft(Math.max(0, Math.ceil((endsAt - Date.now()) / 1000)));
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  const start = useCallback((seconds: number) => {
    setSecondsLeft(seconds);
    setEndsAt(Date.now() + seconds * 1000);
  }, []);

  return { secondsLeft, start };
}

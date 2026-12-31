import { useEffect, useState } from "react";

/**
 * Milliseconds until a moment, starting from the server's clock. The browser only measures
 * how long the page has been open, so a wrong clock on the device changes nothing.
 */
export function useServerCountdown(endsAt: string, serverNow: string): number {
  const millisecondsAtStart = Math.max(0, Date.parse(endsAt) - Date.parse(serverNow));
  const [millisecondsLeft, setMillisecondsLeft] = useState(millisecondsAtStart);

  useEffect(() => {
    const openedAt = performance.now();
    const update = () =>
      setMillisecondsLeft(Math.max(0, millisecondsAtStart - (performance.now() - openedAt)));
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, [millisecondsAtStart]);

  return millisecondsLeft;
}

"use client";

import { toLocaleDigits } from "@occasio/i18n";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useLocale } from "@/locale/locale-provider";
import { useServerCountdown } from "./use-server-countdown";

const REFRESH_EVERY_MILLISECONDS = 60_000;

interface RegistrationCountdownProps {
  closesAt: string;
  serverNow: string;
}

export function RegistrationCountdown({ closesAt, serverNow }: RegistrationCountdownProps) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const millisecondsLeft = useServerCountdown(closesAt, serverNow);
  const hasEnded = millisecondsLeft === 0;

  // Asks the server again now and then, because staff may have moved the deadline. Phones
  // also stop timers while asleep, so it asks when the visitor comes back to the page.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    const timer = setInterval(refresh, REFRESH_EVERY_MILLISECONDS);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [router]);

  // Only the server decides that registration is closed, so ask it at zero.
  useEffect(() => {
    if (hasEnded) router.refresh();
  }, [hasEnded, router]);

  const secondsLeft = Math.ceil(millisecondsLeft / 1000);
  const parts = [
    { label: messages.countdown.days, value: Math.floor(secondsLeft / 86_400) },
    { label: messages.countdown.hours, value: Math.floor(secondsLeft / 3600) % 24 },
    { label: messages.countdown.minutes, value: Math.floor(secondsLeft / 60) % 60 },
    { label: messages.countdown.seconds, value: secondsLeft % 60 },
  ];

  return (
    <div role="timer" className="grid grid-cols-4 gap-2 text-center">
      {parts.map(({ label, value }) => (
        <div key={label} className="rounded-lg bg-secondary py-3 text-secondary-foreground">
          <div className="text-2xl font-semibold tabular-nums">
            {toLocaleDigits(String(value).padStart(2, "0"), locale)}
          </div>
          <div className="text-xs">{label}</div>
        </div>
      ))}
    </div>
  );
}

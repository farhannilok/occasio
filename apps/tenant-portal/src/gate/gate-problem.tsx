"use client";

import type { ApiError, ErrorCode } from "@occasio/contracts";
import { fillMessage, formatDuration } from "@occasio/i18n";
import { Button } from "@occasio/ui";
import { CircleX, TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useLocale } from "@/locale/locale-provider";
import { useCountdown } from "@/login/use-countdown";

/** These say something about the ticket. All others are about us or the connection. */
const TICKET_PROBLEMS: ErrorCode[] = ["TICKET_UNKNOWN", "TICKET_FOR_OTHER_EVENT"];

interface GateProblemProps {
  /** Leave out when the QR code was not a ticket. */
  error?: ApiError;
  onRetry: () => void;
  onNext: () => void;
}

/** Keeps "do not let in" and "we could not check" clearly apart. */
export function GateProblem({ error, onRetry, onNext }: GateProblemProps) {
  const { locale, messages } = useLocale();
  const { secondsLeft } = useCountdown(error?.retryAfterSeconds);
  const isTicketRefused = !error || TICKET_PROBLEMS.includes(error.code);
  const Icon = isTicketRefused ? CircleX : TriangleAlert;

  return (
    <div className="grid justify-items-center gap-5 py-12 text-center">
      <Icon
        aria-hidden="true"
        className={isTicketRefused ? "size-16 text-destructive" : "size-16 text-muted-foreground"}
      />
      <p role="alert" className="text-lg font-medium text-balance">
        {error
          ? fillMessage(messages.errors[error.code], { time: formatDuration(secondsLeft, locale) })
          : messages.gate.notATicket}
      </p>
      <div className="flex flex-wrap justify-center gap-2">
        {error?.code === "UNAUTHENTICATED" ? (
          <Button asChild>
            <Link href="/admin/login">{messages.common.logIn}</Link>
          </Button>
        ) : (
          !isTicketRefused && (
            <Button onClick={onRetry} disabled={secondsLeft > 0}>
              {messages.common.tryAgain}
            </Button>
          )
        )}
        <Button variant={isTicketRefused ? "default" : "outline"} onClick={onNext}>
          {messages.gate.next}
        </Button>
      </div>
    </div>
  );
}

"use client";

import {
  type ApiError,
  type GateCounts,
  type GateTicket,
  ticketCodeSchema,
} from "@occasio/contracts";
import { fillMessage, formatNumber } from "@occasio/i18n";
import { Card, Spinner } from "@occasio/ui";
import { useState } from "react";
import { useLocale } from "@/locale/locale-provider";
import { findCounts, findTicket } from "./ask-gate";
import { CodeForm } from "./code-form";
import { GateProblem } from "./gate-problem";
import { TicketCheck } from "./ticket-check";
import { TicketScanner } from "./ticket-scanner";

type Step =
  | { name: "scan" }
  | { name: "checking" }
  | { name: "ticket"; code: string; ticket: GateTicket }
  /** Without a code, the QR code was not a ticket at all. */
  | { name: "problem"; code?: string; error?: ApiError };

interface GatePanelProps {
  eventId: string;
  countsAtFirst: GateCounts;
}

/**
 * One ticket at a time: scan, look, let in, next. Nothing here reloads the page, because
 * without internet that would replace the scanner with the browser's own error page.
 */
export function GatePanel({ eventId, countsAtFirst }: GatePanelProps) {
  const { locale, messages } = useLocale();
  const texts = messages.gate;
  const [step, setStep] = useState<Step>({ name: "scan" });
  const [lastText, setLastText] = useState<string | null>(null);
  const [counts, setCounts] = useState(countsAtFirst);

  async function find(code: string) {
    setStep({ name: "checking" });
    const result = await findTicket(eventId, code);
    setStep(
      result.error
        ? { name: "problem", code, error: result.error }
        : { name: "ticket", code, ticket: result.ticket },
    );
  }

  function readScan(text: string) {
    setLastText(text);
    const code = ticketCodeSchema.safeParse(text);
    if (code.success) find(code.data);
    else setStep({ name: "problem" });
  }

  async function updateCounts() {
    const newCounts = await findCounts(eventId);
    if (newCounts) setCounts(newCounts);
  }

  const scanNext = () => setStep({ name: "scan" });

  return (
    <Card className="grid grid-cols-1 gap-5">
      <p className="text-sm text-muted-foreground">
        {fillMessage(texts.entered, {
          entered: formatNumber(counts.entered, locale),
          total: formatNumber(counts.total, locale),
        })}
      </p>
      {step.name === "scan" && (
        <>
          <div className="grid gap-3">
            <h2 className="text-lg font-semibold">{texts.scan}</h2>
            <TicketScanner lastCode={lastText} onScan={readScan} />
            <p className="text-sm text-muted-foreground">{texts.scanHint}</p>
          </div>
          <CodeForm onFind={find} />
        </>
      )}
      {step.name === "checking" && (
        <p role="status" className="grid justify-items-center gap-3 py-24 text-muted-foreground">
          <Spinner className="size-8" />
          {texts.checking}
        </p>
      )}
      {step.name === "ticket" && (
        <TicketCheck
          eventId={eventId}
          code={step.code}
          ticketAtFirst={step.ticket}
          onChanged={updateCounts}
          onNext={scanNext}
        />
      )}
      {step.name === "problem" && (
        <GateProblem
          error={step.error}
          onRetry={() => (step.code ? find(step.code) : scanNext())}
          onNext={scanNext}
        />
      )}
    </Card>
  );
}

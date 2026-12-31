"use client";

import {
  type PaymentMethod,
  paymentMethodSchema,
  type Registration,
  startedPaymentSchema,
} from "@occasio/contracts";
import { fillMessage, formatDuration, formatTaka } from "@occasio/i18n";
import { Button, Card, RadioCard, RadioGroup } from "@occasio/ui";
import { CreditCard, Landmark, type LucideIcon, Smartphone } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useEffect } from "react";
import { useServerCountdown } from "@/event/use-server-countdown";
import { SaveResult } from "@/form/save-result";
import { useSave } from "@/form/use-save";
import { useLocale } from "@/locale/locale-provider";

const ICONS: Record<PaymentMethod, LucideIcon> = {
  bkash: Smartphone,
  nagad: Smartphone,
  rocket: Smartphone,
  card: CreditCard,
  bank: Landmark,
};

export function PaymentForm({ registration }: { registration: Registration }) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const texts = messages.payment;
  const { save, isSaving, errorMessage } = useSave();
  const { id, amountPaisa, reservedUntil, serverNow } = registration;
  const secondsLeft = Math.ceil(useServerCountdown(reservedUntil, serverNow) / 1000);
  const hasExpired = secondsLeft === 0;

  // The server decides that the time is over, and then shows what to do next.
  useEffect(() => {
    if (hasExpired) router.refresh();
  }, [hasExpired, router]);

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const method = new FormData(event.currentTarget).get("method");
    save("POST", `/registrations/${id}/payments`, { method }, (payment) =>
      router.push(startedPaymentSchema.parse(payment).checkoutPath),
    );
  }

  return (
    <Card>
      <form onSubmit={submit} className="grid grid-cols-1 gap-5">
        <p role="timer" className="rounded-lg bg-secondary px-4 py-3 text-sm tabular-nums">
          {fillMessage(texts.timeLeft, { time: formatDuration(secondsLeft, locale) })}
        </p>
        <h2 className="text-lg font-semibold">{texts.chooseMethod}</h2>
        <RadioGroup
          name="method"
          defaultValue="bkash"
          aria-label={texts.chooseMethod}
          className="sm:grid-cols-2"
        >
          {paymentMethodSchema.options.map((method) => {
            const Icon = ICONS[method];
            return (
              <RadioCard key={method} value={method}>
                <Icon aria-hidden="true" className="size-5 shrink-0 text-primary" />
                <span className="font-medium">{texts.methods[method]}</span>
              </RadioCard>
            );
          })}
        </RadioGroup>
        <Button type="submit" variant="highlight" size="lg" isLoading={isSaving}>
          {fillMessage(texts.pay, { amount: formatTaka(amountPaisa, locale) })}
        </Button>
        <SaveResult isSaved={false} errorMessage={errorMessage} />
      </form>
    </Card>
  );
}

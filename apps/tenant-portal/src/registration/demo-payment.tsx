"use client";

import type { Registration } from "@occasio/contracts";
import { formatTaka } from "@occasio/i18n";
import { Button, Card } from "@occasio/ui";
import { FlaskConical } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { SaveResult } from "@/form/save-result";
import { useSave } from "@/form/use-save";
import { useLocale } from "@/locale/locale-provider";

interface DemoPaymentProps {
  registration: Registration;
  paymentId: string;
}

/**
 * Stands where the page of a payment company will be. It never looks like bKash or a bank
 * and never asks for a PIN, so nobody learns to type one into a page that is not theirs.
 */
export function DemoPayment({ registration, paymentId }: DemoPaymentProps) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const texts = messages.payment;
  const [chosen, setChosen] = useState<boolean>();
  const { save, isSaving, errorMessage } = useSave();

  function finish(isSuccessful: boolean) {
    setChosen(isSuccessful);
    save("POST", `/demo-payments/${paymentId}`, { isSuccessful }, () => {
      router.replace(`/registrations/${registration.id}`);
      router.refresh();
    });
  }
  const describe = (isSuccessful: boolean) => ({
    onClick: () => finish(isSuccessful),
    disabled: isSaving,
    isLoading: isSaving && chosen === isSuccessful,
  });

  return (
    <Card className="grid gap-5 text-center">
      <FlaskConical aria-hidden="true" className="size-10 justify-self-center text-primary" />
      <h1 className="text-2xl font-semibold">{texts.demoTitle}</h1>
      <p className="rounded-lg bg-highlight px-4 py-3 text-sm text-highlight-foreground">
        {texts.demoExplanation}
      </p>
      <p className="text-3xl font-bold">{formatTaka(registration.amountPaisa, locale)}</p>
      <div className="grid gap-2 sm:grid-cols-2">
        <Button variant="outline" className="sm:order-first" {...describe(false)}>
          {texts.demoFail}
        </Button>
        <Button className="order-first sm:order-last" {...describe(true)}>
          {texts.demoSucceed}
        </Button>
      </div>
      <SaveResult isSaved={false} errorMessage={errorMessage} />
    </Card>
  );
}

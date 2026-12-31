"use client";

import { fillMessage, formatDuration, toLocaleDigits } from "@occasio/i18n";
import { Button, CodeField } from "@occasio/ui";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { sendToApi } from "@/api/browser";
import { useLocale } from "@/locale/locale-provider";
import type { SentCode } from "./login-form";
import { requestLoginCode } from "./request-login-code";
import { useApiError } from "./use-api-error";
import { useCountdown } from "./use-countdown";

/** The API sends one code a minute at most, so the button waits just as long. */
const SECONDS_BEFORE_SENDING_AGAIN = 60;

interface CodeStepProps {
  sentCode: SentCode;
  onSentAgain: (sentCode: SentCode) => void;
  onChangeIdentifier: () => void;
}

export function CodeStep({ sentCode, onSentAgain, onChangeIdentifier }: CodeStepProps) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const { identifier, challenge } = sentCode;
  const [isBusy, startWork] = useTransition();
  const [attempts, setAttempts] = useState(0);
  const { secondsLeft } = useCountdown(SECONDS_BEFORE_SENDING_AGAIN);
  const apiError = useApiError();

  function logIn(code: string) {
    if (isBusy) return;
    startWork(async () => {
      const result = await sendToApi("/guest/login", { challengeId: challenge.challengeId, code });
      if (result.error) {
        apiError.show(result.error);
        setAttempts((count) => count + 1);
        return;
      }
      router.replace("/");
      router.refresh();
    });
  }

  const sendAgain = () =>
    startWork(async () => {
      const result = await requestLoginCode(identifier);
      if (result.error) apiError.show(result.error);
      else onSentAgain(result.sentCode);
    });

  return (
    <div className="grid gap-6 text-center">
      <div className="grid gap-2">
        <h1 className="text-2xl font-semibold">{messages.login.codeTitle}</h1>
        <p className="text-muted-foreground">
          {fillMessage(messages.login.codeSentTo, {
            identifier: toLocaleDigits(identifier, locale),
          })}
        </p>
      </div>

      {challenge.demoCode && (
        <p className="rounded-lg bg-highlight px-4 py-3 text-highlight-foreground">
          {messages.login.demoNotice}{" "}
          <strong className="font-mono text-lg tracking-widest">{challenge.demoCode}</strong>
        </p>
      )}

      <CodeField
        // Empties the boxes after a wrong code, ready for the next try.
        key={attempts}
        name="code"
        label={messages.login.code}
        error={apiError.message}
        // Not disabled while checking, because a disabled field loses the keyboard.
        disabled={apiError.isWaiting}
        onComplete={logIn}
      />

      <div className="grid justify-items-center gap-2 text-sm">
        {secondsLeft > 0 ? (
          <span className="text-muted-foreground">
            {fillMessage(messages.login.sendAgainIn, { time: formatDuration(secondsLeft, locale) })}
          </span>
        ) : (
          <Button variant="outline" size="small" onClick={sendAgain} disabled={isBusy}>
            {messages.login.sendAgain}
          </Button>
        )}
        <Button variant="ghost" size="small" onClick={onChangeIdentifier} disabled={isBusy}>
          {messages.login.changeIdentifier}
        </Button>
      </div>
    </div>
  );
}

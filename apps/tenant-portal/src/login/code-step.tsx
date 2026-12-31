"use client";

import { fillMessage, formatDuration, toLocaleDigits } from "@occasio/i18n";
import { Button, CodeField, Spinner } from "@occasio/ui";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { sendToApi } from "@/api/browser";
import { useApiError } from "@/api/use-api-error";
import { useLocale } from "@/locale/locale-provider";
import type { SentCode } from "./login-form";
import { requestLoginCode } from "./request-login-code";
import { useCountdown } from "./use-countdown";

/** The API sends one code a minute at most, so the button waits just as long. */
const SECONDS_BEFORE_SENDING_AGAIN = 60;

interface CodeStepProps {
  sentCode: SentCode;
  /** Where to go after logging in. */
  nextPath: string;
  onSentAgain: (sentCode: SentCode) => void;
  onChangeIdentifier: () => void;
}

export function CodeStep({ sentCode, nextPath, onSentAgain, onChangeIdentifier }: CodeStepProps) {
  const router = useRouter();
  const { locale, messages } = useLocale();
  const { identifier, challenge } = sentCode;
  const [isChecking, startChecking] = useTransition();
  const [isSending, startSending] = useTransition();
  const [attempts, setAttempts] = useState(0);
  const { secondsLeft } = useCountdown(SECONDS_BEFORE_SENDING_AGAIN);
  const apiError = useApiError();

  function logIn(code: string) {
    if (isChecking) return;
    startChecking(async () => {
      const result = await sendToApi("/guest/login", { challengeId: challenge.challengeId, code });
      if (result.error) {
        apiError.show(result.error);
        setAttempts((count) => count + 1);
        return;
      }
      startChecking(() => {
        router.replace(nextPath);
        router.refresh();
      });
    });
  }

  const sendAgain = () =>
    startSending(async () => {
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
        {isChecking && (
          <span role="status" className="flex items-center gap-2">
            <Spinner /> {messages.login.checking}
          </span>
        )}
        {secondsLeft > 0 ? (
          <span className="text-muted-foreground">
            {fillMessage(messages.login.sendAgainIn, { time: formatDuration(secondsLeft, locale) })}
          </span>
        ) : (
          <Button variant="outline" size="sm" onClick={sendAgain} isLoading={isSending}>
            {messages.login.sendAgain}
          </Button>
        )}
        <Button
          variant="link"
          size="sm"
          onClick={onChangeIdentifier}
          disabled={isChecking || isSending}
        >
          {messages.login.changeIdentifier}
        </Button>
      </div>
    </div>
  );
}

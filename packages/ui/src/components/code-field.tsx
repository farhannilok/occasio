"use client";

import { useId } from "react";
import { InputOTP, InputOTPGroup, InputOTPSeparator, InputOTPSlot } from "./input-otp";

/** Bangla keyboards type Bangla digits. The API understands both kinds. */
const ONLY_DIGITS = "^[0-9০-৯]+$";
const NOT_A_DIGIT = /[^0-9০-৯]/g;

/** Two groups of three, because that is how people remember a code from an SMS. */
const FIRST_GROUP = [0, 1, 2];
const SECOND_GROUP = [3, 4, 5];
const CODE_LENGTH = FIRST_GROUP.length + SECOND_GROUP.length;

interface CodeFieldProps {
  label: string;
  name: string;
  error?: string;
  disabled?: boolean;
  /** Runs as soon as the last digit is in, so nobody has to look for a button. */
  onComplete?: (code: string) => void;
}

/** A labelled box for each digit of a one-time code. */
export function CodeField({ label, name, error, disabled, onComplete }: CodeFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const hasError = error !== undefined;

  const renderSlot = (index: number) => (
    <InputOTPSlot key={index} index={index} aria-invalid={hasError} />
  );

  return (
    <div className="grid justify-items-center gap-3 text-center">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <InputOTP
        id={id}
        name={name}
        maxLength={CODE_LENGTH}
        pattern={ONLY_DIGITS}
        // People copy "123 456" or a whole sentence. Keep only the digits.
        pasteTransformer={(text) => text.replace(NOT_A_DIGIT, "")}
        autoComplete="one-time-code"
        // The code is always the only next step, so typing can start at once.
        autoFocus
        disabled={disabled}
        aria-invalid={hasError}
        aria-describedby={hasError ? errorId : undefined}
        onComplete={onComplete}
      >
        <InputOTPGroup>{FIRST_GROUP.map(renderSlot)}</InputOTPGroup>
        <InputOTPSeparator />
        <InputOTPGroup>{SECOND_GROUP.map(renderSlot)}</InputOTPGroup>
      </InputOTP>
      {hasError && (
        <p id={errorId} role="alert" className="text-sm text-balance text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}

"use client";

import { OTPInput, OTPInputContext } from "input-otp";
import { MinusIcon } from "lucide-react";
import { type ComponentProps, useContext } from "react";
import { classNames } from "../class-names";

/**
 * The shadcn/ui "Input OTP" (https://ui.shadcn.com/docs/components/input-otp), in
 * our colours. Screens normally use CodeField, which adds a label and error.
 */
export function InputOTP({
  className,
  containerClassName,
  ...props
}: ComponentProps<typeof OTPInput>) {
  return (
    <OTPInput
      containerClassName={classNames(
        "flex items-center gap-2 has-disabled:opacity-50",
        containerClassName,
      )}
      className={classNames("disabled:cursor-not-allowed", className)}
      {...props}
    />
  );
}

export function InputOTPGroup({ className, ...props }: ComponentProps<"div">) {
  return <div className={classNames("flex items-center", className)} {...props} />;
}

export function InputOTPSlot({
  index,
  className,
  ...props
}: ComponentProps<"div"> & { index: number }) {
  const slot = useContext(OTPInputContext).slots[index];

  return (
    <div
      data-active={slot?.isActive}
      className={classNames(
        "relative flex h-9 w-9 items-center justify-center border-y border-r border-input bg-card text-sm text-card-foreground shadow-xs transition-all first:rounded-l-md first:border-l last:rounded-r-md aria-invalid:border-destructive data-[active=true]:z-10 data-[active=true]:border-ring data-[active=true]:ring-3 data-[active=true]:ring-ring/50",
        className,
      )}
      {...props}
    >
      {slot?.char}
      {slot?.hasFakeCaret && (
        <div className="h-4 w-px animate-caret-blink bg-foreground duration-1000" />
      )}
    </div>
  );
}

/** Only decoration, so screen readers skip it. */
export function InputOTPSeparator({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      aria-hidden="true"
      className={classNames("text-muted-foreground [&_svg]:size-4", className)}
      {...props}
    >
      <MinusIcon />
    </div>
  );
}

import type { ComponentProps } from "react";
import { classNames } from "../class-names";
import { Field, type FieldTexts } from "./field";

/** Text is 16 pixels on phones, because iPhones zoom in on every tap when it is smaller. */
export const INPUT_CLASSES =
  "h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-base text-card-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-3 disabled:opacity-50 aria-invalid:border-destructive md:text-sm";

/** A labelled text box, in the size of the shadcn/ui input. */
export function TextField({
  label,
  required,
  hint,
  error,
  className,
  ...props
}: ComponentProps<"input"> & FieldTexts) {
  return (
    <Field label={label} required={required} hint={hint} error={error}>
      {(control) => (
        <input {...control} className={classNames(INPUT_CLASSES, className)} {...props} />
      )}
    </Field>
  );
}

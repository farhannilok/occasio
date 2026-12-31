import type { ComponentProps } from "react";
import { classNames } from "../class-names";
import { Field, type FieldTexts } from "./field";

/** A labelled box for longer text, which grows while typing. */
export function TextAreaField({
  label,
  required,
  hint,
  error,
  className,
  ...props
}: ComponentProps<"textarea"> & FieldTexts) {
  return (
    <Field label={label} required={required} hint={hint} error={error}>
      {(control) => (
        <textarea
          {...control}
          required={required}
          className={classNames(
            "field-sizing-content min-h-24 w-full rounded-md border border-input bg-card px-3 py-2 text-base text-card-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-3 disabled:opacity-50 aria-invalid:border-destructive md:text-sm",
            className,
          )}
          {...props}
        />
      )}
    </Field>
  );
}

import { type ReactNode, useId } from "react";
import { classNames } from "../class-names";

export interface FieldTexts {
  label: string;
  /** Marks the label with a star. */
  required?: boolean;
  hint?: string;
  /** Shown in place of the hint, and read aloud by screen readers. */
  error?: string;
}

interface FieldProps extends FieldTexts {
  /** Receives what connects the control to its label, hint and error. */
  children: (control: {
    id: string;
    "aria-invalid": boolean;
    "aria-describedby": string | undefined;
  }) => ReactNode;
}

/** The label, hint and error around a form control. */
export function Field({ label, required, hint, error, children }: FieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div className="grid min-w-0 grid-cols-1 content-start gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
        {required && (
          <span aria-hidden="true" className="text-destructive">
            {" *"}
          </span>
        )}
      </label>
      {children({
        id,
        "aria-invalid": error !== undefined,
        "aria-describedby": message ? messageId : undefined,
      })}
      {message && (
        <p
          id={messageId}
          role={error ? "alert" : undefined}
          className={classNames("text-sm", error ? "text-destructive" : "text-muted-foreground")}
        >
          {message}
        </p>
      )}
    </div>
  );
}

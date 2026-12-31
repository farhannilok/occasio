import { type ComponentProps, useId } from "react";
import { classNames } from "../class-names";

type TextFieldProps = ComponentProps<"input"> & {
  label: string;
  hint?: string;
  /** Shown in place of the hint, and read aloud by screen readers. */
  error?: string;
};

/** A labelled text box. The label, hint and error always stay connected to it. */
export function TextField({ label, hint, error, className, ...props }: TextFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div className="grid gap-1.5">
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <input
        id={id}
        aria-invalid={error !== undefined}
        aria-describedby={message ? messageId : undefined}
        // text-base is 16 pixels. With anything smaller, iPhones zoom in on every tap.
        className={classNames(
          "h-12 w-full rounded-lg border border-input bg-card px-3.5 text-base text-card-foreground transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-3 disabled:opacity-50 aria-invalid:border-destructive",
          className,
        )}
        {...props}
      />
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

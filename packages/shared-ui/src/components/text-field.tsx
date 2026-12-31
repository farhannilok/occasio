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
        // The size of the shadcn/ui input. Its text is 16 pixels on phones, because
        // iPhones zoom in on every tap when it is smaller.
        className={classNames(
          "h-9 w-full rounded-md border border-input bg-card px-3 py-1 text-base text-card-foreground shadow-xs transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:outline-3 disabled:opacity-50 aria-invalid:border-destructive md:text-sm",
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

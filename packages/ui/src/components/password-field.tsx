"use client";

import { Eye, EyeOff } from "lucide-react";
import { type ComponentProps, useState } from "react";
import { classNames } from "../class-names";
import { Button } from "./button";
import { Field, type FieldTexts } from "./field";
import { INPUT_CLASSES } from "./text-field";

type PasswordFieldProps = Omit<ComponentProps<"input">, "type"> &
  FieldTexts & {
    /** Names of the eye button, for people who cannot see the icon. */
    showLabel: string;
    hideLabel: string;
  };

/** A labelled password box with an eye button, to check what was typed. */
export function PasswordField({
  label,
  required,
  hint,
  error,
  showLabel,
  hideLabel,
  className,
  ...props
}: PasswordFieldProps) {
  const [isVisible, setIsVisible] = useState(false);
  const Icon = isVisible ? EyeOff : Eye;

  return (
    <Field label={label} required={required} hint={hint} error={error}>
      {(control) => (
        <div className="relative">
          <input
            {...control}
            required={required}
            type={isVisible ? "text" : "password"}
            className={classNames(INPUT_CLASSES, "pr-10", className)}
            {...props}
          />
          <Button
            variant="ghost"
            size="icon"
            className="absolute inset-y-0 right-0 text-muted-foreground"
            aria-label={isVisible ? hideLabel : showLabel}
            onClick={() => setIsVisible(!isVisible)}
            type="button"
          >
            <Icon aria-hidden="true" />
          </Button>
        </div>
      )}
    </Field>
  );
}

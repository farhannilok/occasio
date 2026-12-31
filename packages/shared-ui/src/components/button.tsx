import { cva, type VariantProps } from "class-variance-authority";
import { Slot } from "radix-ui";
import type { ComponentProps } from "react";
import { classNames } from "../class-names";

const buttonStyles = cva(
  "inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg font-medium whitespace-nowrap transition-[background-color,opacity,scale] duration-150 active:scale-[0.98] focus-visible:outline-3 focus-visible:outline-offset-2 disabled:pointer-events-none disabled:opacity-50 [&_svg]:size-5 [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        primary: "bg-primary text-primary-foreground hover:bg-primary/90",
        /** The single most important action on a screen, such as "Register". */
        highlight: "bg-highlight text-highlight-foreground hover:bg-highlight/90",
        outline: "border border-input bg-card text-card-foreground hover:bg-muted",
        ghost: "hover:bg-muted",
        destructive: "bg-destructive text-destructive-foreground hover:bg-destructive/90",
      },
      size: {
        small: "h-9 px-3 text-sm",
        /** 44 pixels: large enough to press with a thumb. */
        medium: "h-11 px-5",
        large: "h-13 px-7 text-lg",
      },
    },
    defaultVariants: { variant: "primary", size: "medium" },
  },
);

type ButtonProps = ComponentProps<"button"> &
  VariantProps<typeof buttonStyles> & {
    /** Gives the look to the child instead, usually a link. */
    asChild?: boolean;
  };

export function Button({ className, variant, size, asChild, ...props }: ButtonProps) {
  const Component = asChild ? Slot.Root : "button";
  return (
    <Component className={classNames(buttonStyles({ variant, size }), className)} {...props} />
  );
}

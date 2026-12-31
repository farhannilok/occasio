import { CircleIcon } from "lucide-react";
import { RadioGroup as Primitive } from "radix-ui";
import { type ComponentProps, type ReactNode, useId } from "react";
import { classNames } from "../class-names";

/** The shadcn/ui radio group (https://ui.shadcn.com/docs/components/radio-group). */
export function RadioGroup({ className, ...props }: ComponentProps<typeof Primitive.Root>) {
  return <Primitive.Root className={classNames("grid gap-3", className)} {...props} />;
}

interface RadioCardProps {
  value: string;
  disabled?: boolean;
  children: ReactNode;
}

/** The "choice card" from the same page: the whole card can be pressed. */
export function RadioCard({ value, disabled, children }: RadioCardProps) {
  const id = useId();
  return (
    <label
      htmlFor={id}
      className="flex cursor-pointer items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-accent has-disabled:cursor-not-allowed has-disabled:opacity-60 has-data-[state=checked]:border-primary has-data-[state=checked]:bg-accent"
    >
      <Primitive.Item
        id={id}
        value={value}
        disabled={disabled}
        className="aspect-square size-4 shrink-0 rounded-full border border-input text-primary shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      >
        <Primitive.Indicator className="grid place-content-center">
          <CircleIcon className="size-2 fill-primary" />
        </Primitive.Indicator>
      </Primitive.Item>
      {children}
    </label>
  );
}

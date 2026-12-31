import { CheckIcon } from "lucide-react";
import { Checkbox } from "radix-ui";
import { type ComponentProps, useId } from "react";

/** The shadcn/ui checkbox (https://ui.shadcn.com/docs/components/checkbox) with a label. */
export function CheckboxField({
  label,
  ...props
}: ComponentProps<typeof Checkbox.Root> & { label: string }) {
  const id = useId();
  return (
    <div className="flex items-center gap-2">
      <Checkbox.Root
        id={id}
        className="size-4 shrink-0 rounded-[4px] border border-input shadow-xs outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-50 data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground"
        {...props}
      >
        <Checkbox.Indicator className="grid place-content-center">
          <CheckIcon className="size-3.5" />
        </Checkbox.Indicator>
      </Checkbox.Root>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
    </div>
  );
}

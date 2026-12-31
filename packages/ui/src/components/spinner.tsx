import { Loader2Icon } from "lucide-react";
import type { ComponentProps } from "react";
import { classNames } from "../class-names";

/**
 * The shadcn/ui spinner (https://ui.shadcn.com/docs/components/spinner), for buttons that
 * are waiting for an answer. While a page loads, use Skeleton instead.
 */
export function Spinner({ className, ...props }: ComponentProps<"svg">) {
  return (
    <Loader2Icon
      aria-hidden="true"
      className={classNames("size-4 animate-spin", className)}
      {...props}
    />
  );
}

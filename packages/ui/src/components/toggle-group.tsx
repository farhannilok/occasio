import { ToggleGroup as Primitive } from "radix-ui";
import type { ComponentProps } from "react";
import { classNames } from "../class-names";

/** The shadcn/ui toggle group (https://ui.shadcn.com/docs/components/toggle-group), outlined. */
export function ToggleGroup({ className, ...props }: ComponentProps<typeof Primitive.Root>) {
  return (
    <Primitive.Root
      className={classNames("flex w-fit items-center rounded-md shadow-xs", className)}
      {...props}
    />
  );
}

export function ToggleGroupItem({ className, ...props }: ComponentProps<typeof Primitive.Item>) {
  return (
    <Primitive.Item
      className={classNames(
        "inline-flex h-9 min-w-9 shrink-0 items-center justify-center border border-l-0 border-input bg-transparent px-2 text-sm font-medium transition-[color,box-shadow] outline-none first:rounded-l-md first:border-l last:rounded-r-md hover:bg-muted focus-visible:z-10 focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:pointer-events-none disabled:opacity-50 data-[state=on]:bg-accent data-[state=on]:text-accent-foreground [&_svg]:pointer-events-none [&_svg]:size-4",
        className,
      )}
      {...props}
    />
  );
}

import type { ComponentProps } from "react";
import { classNames } from "../class-names";

/**
 * The shadcn/ui skeleton (https://ui.shadcn.com/docs/components/skeleton): a soft shape
 * that holds the place of something still loading.
 */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div className={classNames("animate-pulse rounded-md bg-secondary", className)} {...props} />
  );
}

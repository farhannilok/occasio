import type { ComponentProps } from "react";
import { classNames } from "../class-names";

export function Card({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      className={classNames(
        "rounded-2xl border bg-card p-5 text-card-foreground shadow-xs sm:p-7",
        className,
      )}
      {...props}
    />
  );
}

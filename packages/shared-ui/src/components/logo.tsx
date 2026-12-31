import type { ComponentProps } from "react";
import { classNames } from "../class-names";

/** The "O" of Occasio: a ticket with its two punched notches, and a door opening in it. */
export function LogoMark({ className, ...props }: ComponentProps<"svg">) {
  return (
    <svg
      viewBox="0 0 48 48"
      aria-hidden="true"
      className={classNames("size-9 text-primary", className)}
      {...props}
    >
      <path
        fill="currentColor"
        fillRule="evenodd"
        d="M13 3h22a9 9 0 0 1 9 9v7a5 5 0 0 0 0 10v7a9 9 0 0 1-9 9H13a9 9 0 0 1-9-9v-7a5 5 0 0 0 0-10v-7a9 9 0 0 1 9-9Zm3 32V21a8 8 0 0 1 16 0v14Z"
      />
      <path className="fill-highlight" d="M16 35V21a8 8 0 0 1 7-7.94V39Z" />
    </svg>
  );
}

export function Logo({ className, ...props }: ComponentProps<"span">) {
  return (
    <span className={classNames("inline-flex items-center gap-2.5", className)} {...props}>
      <LogoMark />
      <span className="text-2xl font-semibold tracking-tight">occasio</span>
    </span>
  );
}

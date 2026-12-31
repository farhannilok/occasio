import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

/** Joins class names. When two of them disagree, such as p-2 and p-4, the last one wins. */
export function classNames(...values: ClassValue[]): string {
  return twMerge(clsx(values));
}

import type { Locale } from "./locale.js";
import { bn, type Messages } from "./messages/bn.js";
import { en } from "./messages/en.js";

export type { Messages };

const messagesByLocale: Record<Locale, Messages> = { bn, en };

export function getMessages(locale: Locale): Messages {
  return messagesByLocale[locale];
}

/** fillMessage("Try again in {time}", { time: "0:45" }) → "Try again in 0:45" */
export function fillMessage(message: string, values: Record<string, string>): string {
  return message.replace(/\{(\w+)\}/g, (placeholder, name) => values[name] ?? placeholder);
}

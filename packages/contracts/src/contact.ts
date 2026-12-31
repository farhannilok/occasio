import { z } from "zod";

const BANGLA_DIGITS = "০১২৩৪৫৬৭৮৯";

/** Bangla keyboards type Bangla digits, so every numeric input must accept both. */
export function toLatinDigits(text: string): string {
  return text.replace(/[০-৯]/g, (digit) => String(BANGLA_DIGITS.indexOf(digit)));
}

/**
 * Accepts any common way of writing a Bangladeshi mobile number and always
 * returns "+8801XXXXXXXXX", so one person cannot appear as two accounts.
 */
export const phoneSchema = z
  .string()
  .max(30)
  .transform((text) => toLatinDigits(text).replace(/[\s()+-]/g, ""))
  .pipe(z.string().regex(/^(?:(?:00)?88)?01[3-9]\d{8}$/))
  .transform((digits) => `+88${digits.slice(-11)}`);

export const emailSchema = z.string().trim().toLowerCase().max(254).pipe(z.email());

/** What people type in a login box: a phone number, or an email as the second option. */
export const identifierSchema = z.union([phoneSchema, emailSchema]);

import { z } from "zod";

/** The API sends a code, never a sentence, so each screen can show it in Bangla or English. */
export const errorCodeSchema = z.enum([
  "ACCOUNT_LOCKED",
  "ALREADY_PAID",
  "CODE_INCORRECT",
  "CREDENTIALS_INCORRECT",
  "DETAILS_MISSING",
  "EVENT_NEEDS_TICKET",
  "FORBIDDEN",
  "IMAGE_INVALID",
  "IMAGE_TOO_LARGE",
  "INTERNAL_ERROR",
  "NOT_FOUND",
  "ORGANIZATION_UNAVAILABLE",
  "PAYMENT_UNAVAILABLE",
  "REGISTRATION_CLOSED",
  "RESERVATION_EXPIRED",
  "SLUG_TAKEN",
  "SOLD_OUT",
  "TICKET_LIMIT_REACHED",
  "TOO_MANY_REQUESTS",
  "UNAUTHENTICATED",
  "VALIDATION_FAILED",
]);
export type ErrorCode = z.infer<typeof errorCodeSchema>;

export const apiErrorSchema = z.object({
  code: errorCodeSchema,
  /** Drives the visible timer on a locked login button. */
  retryAfterSeconds: z.number().int().positive().optional(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

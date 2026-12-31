import { z } from "zod";

/** The API sends a code, never a sentence, so each screen can show it in Bangla or English. */
export const errorCodeSchema = z.enum([
  "ACCOUNT_LOCKED",
  "ALREADY_ENTERED",
  "ALREADY_PAID",
  "CODE_INCORRECT",
  /** Never sent by the API. The browser says it when it could not reach the API. */
  "CONNECTION_FAILED",
  "CREDENTIALS_INCORRECT",
  "DETAILS_MISSING",
  "EMAIL_TAKEN",
  "EVENT_NEEDS_TICKET",
  "FORBIDDEN",
  "GOODIES_ALREADY_GIVEN",
  "IMAGE_INVALID",
  "IMAGE_TOO_LARGE",
  "INTERNAL_ERROR",
  "NOT_FOUND",
  "ORGANIZATION_UNAVAILABLE",
  "PASSWORD_CHANGE_NEEDED",
  "PASSWORD_INCORRECT",
  "PAYMENT_UNAVAILABLE",
  "PHONE_TAKEN",
  "PHOTO_LOCKED",
  "REGISTRATION_CLOSED",
  "RESERVATION_EXPIRED",
  "SLUG_TAKEN",
  "SOLD_OUT",
  "TICKET_FOR_OTHER_EVENT",
  "TICKET_LIMIT_REACHED",
  "TICKET_UNKNOWN",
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

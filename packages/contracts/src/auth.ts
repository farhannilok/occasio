import { z } from "zod";
import { identifierSchema, toLatinDigits } from "./contact.js";

export const PASSWORD_MIN_LENGTH = 10;
/** Hashing a huge password is slow on purpose, so an unlimited length could overload the server. */
export const PASSWORD_MAX_LENGTH = 128;

export const newPasswordSchema = z.string().min(PASSWORD_MIN_LENGTH).max(PASSWORD_MAX_LENGTH);

/** Staff login. An existing password is not length-checked, so nothing hints at why it failed. */
export const passwordLoginSchema = z.object({
  identifier: identifierSchema,
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
});
export type PasswordLogin = z.infer<typeof passwordLoginSchema>;

/** Guest login, step 1: ask for a one-time code. */
export const requestLoginCodeSchema = z.object({ identifier: identifierSchema });
export type RequestLoginCode = z.infer<typeof requestLoginCodeSchema>;

/** Guest login, step 2: send the code back with the id of the request it belongs to. */
export const verifyLoginCodeSchema = z.object({
  challengeId: z.uuid(),
  code: z
    .string()
    .trim()
    .transform(toLatinDigits)
    .pipe(z.string().regex(/^\d{6}$/)),
});
export type VerifyLoginCode = z.infer<typeof verifyLoginCodeSchema>;

import { z } from "zod";
import { identifierSchema, toLatinDigits } from "./contact.js";
import { PASSWORD_MAX_LENGTH } from "./password.js";

/** Staff login. An existing password is not length-checked, so nothing hints at why it failed. */
export const passwordLoginSchema = z.object({
  identifier: identifierSchema,
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
});
export type PasswordLogin = z.infer<typeof passwordLoginSchema>;

/** Guest login, step 1: ask for a one-time code. */
export const requestLoginCodeSchema = z.object({ identifier: identifierSchema });
export type RequestLoginCode = z.infer<typeof requestLoginCodeSchema>;

/** The reply to step 1. It is the same whether or not an email has an account. */
export const loginCodeChallengeSchema = z.object({
  challengeId: z.uuid(),
  expiresInSeconds: z.number().int().positive(),
  /** The code itself, sent only in the demo, where no SMS service is connected. */
  demoCode: z.string().optional(),
});
export type LoginCodeChallenge = z.infer<typeof loginCodeChallengeSchema>;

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

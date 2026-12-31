import { z } from "zod";

export const PASSWORD_MIN_LENGTH = 8;
/** Hashing a huge password is slow on purpose, so an unlimited length could overload the server. */
export const PASSWORD_MAX_LENGTH = 128;

/** What attackers try first, here and everywhere. */
const COMMON_WORDS = new Set([
  "abc",
  "abcd",
  "abcdef",
  "abcdefgh",
  "admin",
  "administrator",
  "allah",
  "asdf",
  "asdfgh",
  "asdfghjkl",
  "bangla",
  "bangladesh",
  "bismillah",
  "chittagong",
  "chattogram",
  "cricket",
  "dhaka",
  "football",
  "iloveu",
  "iloveyou",
  "letmein",
  "login",
  "moderator",
  "occasio",
  "pass",
  "password",
  "qwer",
  "qwerty",
  "qwertyuiop",
  "school",
  "secret",
  "teacher",
  "test",
  "user",
  "welcome",
]);

/**
 * Looks only at the letters, so "Password", "password1" and "Password@2027" all count
 * as "password". Nothing left means digits and symbols alone, such as a phone number.
 */
function isEasyToGuess(password: string): boolean {
  const letters = password.toLowerCase().replace(/[^\p{L}\p{M}]/gu, "");
  const isOneLetterRepeated = new Set(letters).size <= 1;
  return isOneLetterRepeated || COMMON_WORDS.has(letters);
}

export const newPasswordSchema = z
  .string()
  .min(PASSWORD_MIN_LENGTH)
  .max(PASSWORD_MAX_LENGTH)
  .refine((password) => !isEasyToGuess(password), { message: "This password is easy to guess" });

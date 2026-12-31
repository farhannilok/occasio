import { randomInt } from "node:crypto";

/** Without 0, O, 1, I and L, which people confuse when they read a code aloud. */
const LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";
const GROUPS = 3;
const GROUP_LENGTH = 4;

/** Such as "K7QM-3XRT-9PAD". For tickets and temporary passwords:
 * easy to read aloud, and far too many to find a valid one by guessing. */
export function createReadableCode(): string {
  const pickLetter = () => LETTERS.charAt(randomInt(LETTERS.length));
  const createGroup = () => Array.from({ length: GROUP_LENGTH }, pickLetter).join("");
  return Array.from({ length: GROUPS }, createGroup).join("-");
}

import { hash, verify } from "@node-rs/argon2";

/** Argon2id with the settings OWASP recommends: slow for an attacker, fine for one login. */
const ARGON2_OPTIONS = { memoryCost: 19_456, timeCost: 2, parallelism: 1 };

const HASH_OF_NOBODY = await hash("nobody has this password", ARGON2_OPTIONS);

export function hashPassword(password: string): Promise<string> {
  return hash(password, ARGON2_OPTIONS);
}

/**
 * Does the same slow work when the person does not exist. A quick answer would tell an
 * attacker which phone numbers have an account.
 */
export async function isCorrectPassword(
  password: string,
  passwordHash: string | undefined,
): Promise<boolean> {
  const matches = await verify(passwordHash ?? HASH_OF_NOBODY, password);
  return matches && passwordHash !== undefined;
}

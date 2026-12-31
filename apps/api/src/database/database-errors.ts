import { DatabaseError } from "pg";

/** A value that must be unique is already taken, such as an event's address. */
export const isUniqueViolation = (error: unknown) => hasCode(error, "23505");

/** A row breaks one of the table's own rules, such as ending before it starts. */
export const isCheckViolation = (error: unknown) => hasCode(error, "23514");

function hasCode(error: unknown, code: string): boolean {
  // Drizzle wraps the error from the database, so look one level deeper.
  const cause = error instanceof Error ? error.cause : undefined;
  return cause instanceof DatabaseError && cause.code === code;
}

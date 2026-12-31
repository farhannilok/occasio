import { DatabaseError } from "pg";

/**
 * A value that must be unique is already taken, such as an event's address. Name the
 * constraint when a table has several.
 */
export const isUniqueViolation = (error: unknown, constraint?: string) =>
  hasCode(error, "23505", constraint);

/** A row breaks one of the table's own rules, such as ending before it starts. */
export const isCheckViolation = (error: unknown) => hasCode(error, "23514");

function hasCode(error: unknown, code: string, constraint?: string): boolean {
  // Drizzle wraps the error from the database, so look one level deeper.
  const cause = error instanceof Error ? error.cause : undefined;
  if (!(cause instanceof DatabaseError) || cause.code !== code) return false;
  return constraint === undefined || cause.constraint === constraint;
}

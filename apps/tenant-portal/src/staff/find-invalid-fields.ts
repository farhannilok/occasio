import type { ZodSafeParseResult } from "zod";

/** The names of the form fields that did not pass, to show an error under each. */
export function findInvalidFields(result: ZodSafeParseResult<unknown>): string[] {
  return result.success ? [] : result.error.issues.map((issue) => String(issue.path[0]));
}

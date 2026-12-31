import { eq, gt, or } from "drizzle-orm";
import { registrations } from "@/database/schema.js";

/** A place is taken by everyone who has paid, and for a short while by those still paying. */
export function holdsPlace(now: Date) {
  return or(eq(registrations.status, "confirmed"), gt(registrations.reservedUntil, now));
}

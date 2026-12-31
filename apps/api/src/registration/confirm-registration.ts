import { eq } from "drizzle-orm";
import type { Transaction } from "@/database/database.js";
import { registrations, tickets } from "@/database/schema.js";
import { createReadableCode } from "@/login/readable-code.js";

/** The only place where tickets become valid. Everyone in the registration gets a code. */
export async function confirmRegistration(
  transaction: Transaction,
  registrationId: string,
): Promise<void> {
  await transaction
    .update(registrations)
    .set({ status: "confirmed", confirmedAt: new Date() })
    .where(eq(registrations.id, registrationId));
  const waiting = await transaction
    .select({ id: tickets.id })
    .from(tickets)
    .where(eq(tickets.registrationId, registrationId));
  for (const { id } of waiting) {
    await transaction.update(tickets).set({ code: createReadableCode() }).where(eq(tickets.id, id));
  }
}

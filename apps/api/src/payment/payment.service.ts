import { Inject, Injectable } from "@nestjs/common";
import type { StartedPayment, StartPayment } from "@occasio/contracts";
import { and, asc, eq, inArray } from "drizzle-orm";
import { ENV, type Env } from "@/config/env.js";
import { Database, type Transaction } from "@/database/database.js";
import { payments, registrations, tickets, ticketTypes } from "@/database/schema.js";
import { ApiException } from "@/errors/api-exception.js";
import { confirmRegistration } from "@/registration/confirm-registration.js";
import type { GuestActor } from "@/registration/registration.service.js";

/**
 * Payments follow the steps of a real payment company: start, leave for its page, and
 * receive its answer. Only the last two are pretended for now, on a page of our own.
 */
@Injectable()
export class PaymentService {
  constructor(
    @Inject(ENV) private readonly env: Env,
    @Inject(Database) private readonly database: Database,
  ) {}

  async start(
    actor: GuestActor,
    registrationId: string,
    { method }: StartPayment,
  ): Promise<StartedPayment> {
    // A real payment company takes this place later.
    if (!this.env.DEMO_PAYMENTS) throw new ApiException("PAYMENT_UNAVAILABLE");

    const { organizationId } = actor;
    return this.database.forOrganization(organizationId, async (transaction) => {
      const { amountPaisa } = await lockUnpaidRegistration(transaction, actor, registrationId);
      const [payment] = await transaction
        .insert(payments)
        // The price comes from our own records, never from the browser.
        .values({ organizationId, registrationId, method, amountPaisa, isDemo: true })
        .returning({ id: payments.id });
      if (!payment) throw new Error("The payment was not saved");
      return { checkoutPath: `/registrations/${registrationId}/demo-payment/${payment.id}` };
    });
  }

  async finishDemo(actor: GuestActor, paymentId: string, isSuccessful: boolean): Promise<void> {
    if (!this.env.DEMO_PAYMENTS) throw new ApiException("NOT_FOUND");

    await this.database.forOrganization(actor.organizationId, async (transaction) => {
      const isThisPayment = and(eq(payments.id, paymentId), eq(payments.isDemo, true));
      const [found] = await transaction
        .select({ registrationId: payments.registrationId })
        .from(payments)
        .where(isThisPayment);
      if (!found) throw new ApiException("NOT_FOUND");
      await lockUnpaidRegistration(transaction, actor, found.registrationId);

      const finished = await transaction
        .update(payments)
        .set({ status: isSuccessful ? "succeeded" : "failed", finishedAt: new Date() })
        // One that is already finished, or was replaced by a new choice, stays as it is.
        .where(and(isThisPayment, eq(payments.status, "started")))
        .returning({ id: payments.id });
      if (finished.length === 0) throw new ApiException("NOT_FOUND");
      if (isSuccessful) await confirmRegistration(transaction, found.registrationId);
    });
  }
}

/**
 * Checks that these places are still the guest's to pay for. It waits in the same line as
 * new registrations, so a place cannot run out and be given away at the same moment.
 */
async function lockUnpaidRegistration(
  transaction: Transaction,
  { guestId }: GuestActor,
  registrationId: string,
) {
  const isOwn = and(eq(registrations.id, registrationId), eq(registrations.guestId, guestId));
  const ownRegistration = transaction
    .select({ id: registrations.id })
    .from(registrations)
    .where(isOwn);
  const chosenTypes = transaction
    .select({ id: tickets.ticketTypeId })
    .from(tickets)
    .where(inArray(tickets.registrationId, ownRegistration));
  await transaction
    .select({ id: ticketTypes.id })
    .from(ticketTypes)
    .where(inArray(ticketTypes.id, chosenTypes))
    .orderBy(asc(ticketTypes.id))
    .for("update");
  const [registration] = await transaction.select().from(registrations).where(isOwn).for("update");

  if (!registration) throw new ApiException("NOT_FOUND");
  if (registration.status === "confirmed") throw new ApiException("ALREADY_PAID");
  if (registration.reservedUntil <= new Date()) throw new ApiException("RESERVATION_EXPIRED");
  return registration;
}

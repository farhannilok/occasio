import { z } from "zod";
import { eventSchema, ticketTypeSchema } from "./event.js";

export const registerSchema = z.object({
  ticketTypeId: z.uuid(),
  /** Printed on the ticket, so the gate can compare it with the person. */
  attendeeName: z.string().trim().min(2).max(80),
});
export type Register = z.infer<typeof registerSchema>;

/** Pending means registered but not paid: no ticket, no goodies and no entry. */
export const registrationStatusSchema = z.enum(["pending", "confirmed"]);

/** A registration as its own guest sees it. */
export const registrationSchema = z.object({
  id: z.uuid(),
  status: registrationStatusSchema,
  attendeeName: z.string(),
  amountPaisa: z.number().int(),
  /** Until this moment the place is kept for the guest to pay. */
  reservedUntil: z.iso.datetime(),
  serverNow: z.iso.datetime(),
  /** Exists only after payment. The QR code on the ticket contains exactly this. */
  ticketCode: z.string().nullable(),
  event: eventSchema.pick({
    slug: true,
    titleBn: true,
    titleEn: true,
    venueBn: true,
    venueEn: true,
    startsAt: true,
  }),
  ticketType: ticketTypeSchema.pick({
    nameBn: true,
    nameEn: true,
    descriptionBn: true,
    descriptionEn: true,
  }),
});
export type Registration = z.infer<typeof registrationSchema>;

export const paymentMethodSchema = z.enum(["bkash", "nagad", "rocket", "card", "bank"]);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;

export const startPaymentSchema = z.object({ method: paymentMethodSchema });
export type StartPayment = z.infer<typeof startPaymentSchema>;

export const startedPaymentSchema = z.object({
  /** The page of the payment company. For the demo it is a page of our own. */
  checkoutPath: z.string(),
});
export type StartedPayment = z.infer<typeof startedPaymentSchema>;

/** Stands in for the payment company's answer while there is no real one. */
export const finishDemoPaymentSchema = z.object({ isSuccessful: z.boolean() });
export type FinishDemoPayment = z.infer<typeof finishDemoPaymentSchema>;

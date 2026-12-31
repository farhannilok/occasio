import { z } from "zod";
import { eventSchema, type Goody, goodySchema, ticketTypeSchema } from "./event.js";
import { guestDetailsSchema } from "./guest.js";

/** Enough for a family. It also stops one person from taking all the places. */
export const MAX_TICKETS_PER_GUEST = 10;

/** For T-shirts and the like. The first three are ages of children, in years. */
export const clothingSizeSchema = z.enum([
  "4-6",
  "7-9",
  "10-12",
  "XS",
  "S",
  "M",
  "L",
  "XL",
  "XXL",
  "3XL",
]);
export type ClothingSize = z.infer<typeof clothingSizeSchema>;

export function asksForSize({ goodies }: { goodies: Goody[] }): boolean {
  return goodies.some((goody) => goody.needsSize);
}

export const registerSchema = z.object({
  /** One for each person attending. */
  tickets: z
    .array(
      z.object({
        ticketTypeId: z.uuid(),
        /** Printed on the ticket, so the gate can compare it with the person. */
        attendeeName: z.string().trim().min(2).max(80),
        /** Needed only when a goody of this ticket comes in sizes. */
        size: clothingSizeSchema.optional(),
      }),
    )
    .min(1)
    .max(MAX_TICKETS_PER_GUEST),
  /** What the event asks from the guest. Saved to their profile for the next time. */
  guestDetails: guestDetailsSchema.partial().optional(),
});
export type Register = z.infer<typeof registerSchema>;

/** Pending means registered but not paid: no ticket, no goodies and no entry. */
export const registrationStatusSchema = z.enum(["pending", "confirmed"]);

/** The entry of one person. */
export const ticketSchema = z.object({
  id: z.uuid(),
  attendeeName: z.string(),
  /** True for the guest's own ticket, and false for everyone they bring along. */
  isForGuest: z.boolean(),
  /** The price at the moment of registering. */
  pricePaisa: z.number().int(),
  /** What this person receives, as promised when they registered. */
  goodies: z.array(goodySchema),
  size: clothingSizeSchema.nullable(),
  /** Exists only after payment. The QR code on the ticket contains exactly this. */
  code: z.string().nullable(),
  ticketType: ticketTypeSchema.pick({ id: true, nameBn: true, nameEn: true }),
});
export type Ticket = z.infer<typeof ticketSchema>;

/** One or more tickets that are paid for together, as their own guest sees them. */
export const registrationSchema = z.object({
  id: z.uuid(),
  status: registrationStatusSchema,
  amountPaisa: z.number().int(),
  /** Until this moment the places are kept for the guest to pay. */
  reservedUntil: z.iso.datetime(),
  serverNow: z.iso.datetime(),
  event: eventSchema.pick({
    slug: true,
    titleBn: true,
    titleEn: true,
    venueBn: true,
    venueEn: true,
    startsAt: true,
  }),
  tickets: z.array(ticketSchema),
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

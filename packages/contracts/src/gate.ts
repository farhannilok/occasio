import { z } from "zod";
import { toLatinDigits } from "./contact.js";
import { ticketSchema } from "./registration.js";

/**
 * Such as "K7QM-3XRT-9PAD". People may type it by hand, so small letters, Bangla digits
 * and missing or extra spaces and lines are fine.
 */
export const ticketCodeSchema = z
  .string()
  .max(60)
  .transform((text) => toLatinDigits(text).toUpperCase().replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^[2-9A-HJKMNP-Z]{12}$/))
  .transform((code) => [code.slice(0, 4), code.slice(4, 8), code.slice(8)].join("-"));

export const findTicketSchema = z.object({
  /** The event at whose gate the staff member stands. */
  eventId: z.uuid(),
  code: ticketCodeSchema,
});
export type FindTicket = z.infer<typeof findTicketSchema>;

/**
 * The browser makes a new id for each press of the button, and sends the same id when it
 * tries again. So a lost answer never looks like a second person with the same ticket.
 */
export const gateActionSchema = z.object({ attemptId: z.uuid() });
export type GateAction = z.infer<typeof gateActionSchema>;

/** When something was done at the gate, and by which staff member. */
const doneSchema = z.object({ at: z.iso.datetime(), by: z.string() });

/** What the gate may know about a ticket. No phone number and no amounts. */
export const gateTicketSchema = ticketSchema
  .pick({ id: true, attendeeName: true, isForGuest: true, goodies: true, size: true })
  .extend({
    ticketType: ticketSchema.shape.ticketType.pick({ nameBn: true, nameEn: true }),
    /** Null for everyone the guest brings along, and for a guest without a photo. */
    photoImageId: z.uuid().nullable(),
    entered: doneSchema.nullable(),
    goodiesGiven: doneSchema.nullable(),
  });
export type GateTicket = z.infer<typeof gateTicketSchema>;

export const gateCountsSchema = z.object({
  entered: z.number().int(),
  /** Everyone with a paid ticket. */
  total: z.number().int(),
});
export type GateCounts = z.infer<typeof gateCountsSchema>;

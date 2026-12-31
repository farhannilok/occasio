import { z } from "zod";
import { eventSchema } from "./event.js";
import { guestProfileSchema } from "./guest.js";
import { paymentMethodSchema, registrationStatusSchema, ticketSchema } from "./registration.js";

export const GUEST_LIST_PAGE_SIZE = 25;

export const guestListSortSchema = z.enum(["name", "tickets", "amount", "registeredOn", "status"]);
export type GuestListSort = z.infer<typeof guestListSortSchema>;

/** What staff search for. It arrives as text in the web address. */
export const guestListQuerySchema = z.object({
  /** Part of a name or phone number. */
  search: z.string().trim().max(80).default(""),
  /** Leave out to see all events. */
  eventId: z.uuid().optional(),
  /** Leave out to see both. */
  status: registrationStatusSchema.optional(),
  /** The newest first, unless staff choose something else. */
  sort: guestListSortSchema.default("registeredOn"),
  direction: z.enum(["asc", "desc"]).default("desc"),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
});
export type GuestListQuery = z.infer<typeof guestListQuerySchema>;

/** One registration, with the guest who made it. */
export const guestListEntrySchema = z.object({
  id: z.uuid(),
  event: eventSchema.pick({ titleBn: true, titleEn: true }),
  guestName: z.string().nullable(),
  phone: z.string(),
  status: registrationStatusSchema,
  ticketCount: z.number().int(),
  /** Null for staff who may not see payments. */
  amountPaisa: z.number().int().nullable(),
  createdAt: z.iso.datetime(),
});
export type GuestListEntry = z.infer<typeof guestListEntrySchema>;

/** One page of the list. */
export const guestListSchema = z.object({
  entries: z.array(guestListEntrySchema),
  /** How many match on all pages together. */
  total: z.number().int(),
  pageCount: z.number().int(),
});
export type GuestList = z.infer<typeof guestListSchema>;

/** Everything staff may know about one registration. */
export const staffRegistrationSchema = guestListEntrySchema
  .omit({ guestName: true, phone: true, ticketCount: true })
  .extend({
    confirmedAt: z.iso.datetime().nullable(),
    /** Null before payment, for free tickets, and for staff who may not see payments. */
    paymentMethod: paymentMethodSchema.nullable(),
    guest: guestProfileSchema.omit({ id: true, email: true }),
    /**
     * Without the code, because whoever has it can enter. Also without the price, because
     * not all staff may see payments.
     */
    tickets: z.array(ticketSchema.omit({ code: true, pricePaisa: true })),
  });
export type StaffRegistration = z.infer<typeof staffRegistrationSchema>;

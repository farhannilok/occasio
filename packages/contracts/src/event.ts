import { z } from "zod";
import { requestedDetailsSchema } from "./guest.js";
import { slugSchema } from "./organization.js";

const titleSchema = z.string().trim().min(2).max(160);
const shortTextSchema = z.string().trim().max(240);
const longTextSchema = z.string().trim().max(5000);
/** A moment in time, always with its time zone: "2027-01-01T19:00:00+06:00". */
const momentSchema = z.iso.datetime({ offset: true });

/** What staff write about an event. Visitors see it in the language they chose. */
export const eventDetailsSchema = z.object({
  slug: slugSchema,
  titleBn: titleSchema,
  titleEn: titleSchema,
  taglineBn: shortTextSchema,
  taglineEn: shortTextSchema,
  descriptionBn: longTextSchema,
  descriptionEn: longTextSchema,
  venueBn: shortTextSchema,
  venueEn: shortTextSchema,
  startsAt: momentSchema,
  endsAt: momentSchema,
});
export type EventDetails = z.infer<typeof eventDetailsSchema>;

export const createEventSchema = eventDetailsSchema.extend({ registrationClosesAt: momentSchema });
export type CreateEvent = z.infer<typeof createEventSchema>;

/** The countdown has its own request, because moderators may change it but not the rest. */
export const setRegistrationDeadlineSchema = z.object({
  /** Null closes registration now, by the server's clock rather than the visitor's. */
  closesAt: momentSchema.nullable(),
});
export type SetRegistrationDeadline = z.infer<typeof setRegistrationDeadlineSchema>;

export const eventStatusSchema = z.enum(["draft", "published"]);
export const setEventStatusSchema = z.object({ status: eventStatusSchema });
export type SetEventStatus = z.infer<typeof setEventStatusSchema>;

/** Something handed over at the event, such as a T-shirt or a mug. */
export const goodySchema = z.object({
  nameBn: z.string().trim().min(1).max(60),
  nameEn: z.string().trim().min(1).max(60),
  /** Asks everyone with this ticket for their size. */
  needsSize: z.boolean(),
});
export type Goody = z.infer<typeof goodySchema>;

export const MAX_GOODIES = 10;

export const ticketTypeDetailsSchema = z.object({
  nameBn: z.string().trim().min(1).max(80),
  nameEn: z.string().trim().min(1).max(80),
  /** What the ticket is for, such as entry and lunch. */
  descriptionBn: shortTextSchema,
  descriptionEn: shortTextSchema,
  /** Whole paisa, because decimals cause rounding mistakes with money. */
  pricePaisa: z.number().int().min(0).max(100_000_000),
  capacity: z.number().int().min(1).max(1_000_000),
  /** Empty when the organization gives nothing extra. */
  goodies: z.array(goodySchema).max(MAX_GOODIES),
  isActive: z.boolean(),
});
export type TicketTypeDetails = z.infer<typeof ticketTypeDetailsSchema>;

export const ticketTypeSchema = ticketTypeDetailsSchema.extend({ id: z.uuid() });
export type TicketType = z.infer<typeof ticketTypeSchema>;

/** A ticket on an event's page. How many are left stays private to the organization. */
export const offeredTicketTypeSchema = ticketTypeSchema.extend({ isSoldOut: z.boolean() });
export type OfferedTicketType = z.infer<typeof offeredTicketTypeSchema>;

/** The banner is wide, for the event's page and cards. The poster is for sharing. */
export const eventImageKindSchema = z.enum(["banner", "poster"]);
export type EventImageKind = z.infer<typeof eventImageKindSchema>;

export const eventSchema = createEventSchema.extend({
  id: z.uuid(),
  bannerImageId: z.uuid().nullable(),
  posterImageId: z.uuid().nullable(),
  status: eventStatusSchema,
  requestedDetails: requestedDetailsSchema,
});
export type Event = z.infer<typeof eventSchema>;

export const eventWithTicketsSchema = eventSchema.extend({
  ticketTypes: z.array(offeredTicketTypeSchema),
  /** The countdown runs from this, never from the clock on the visitor's device. */
  serverNow: momentSchema,
});
export type EventWithTickets = z.infer<typeof eventWithTicketsSchema>;

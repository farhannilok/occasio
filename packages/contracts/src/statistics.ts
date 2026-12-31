import { z } from "zod";
import { goodySchema, ticketTypeSchema } from "./event.js";
import { clothingSizeSchema, paymentMethodSchema } from "./registration.js";

const countSchema = z.number().int();
/** Every amount is null for staff who may not see payments. */
const amountSchema = z.number().int().nullable();

/** How many days the daily figures go back. */
export const STATISTICS_DAYS = 30;

/** The figures of one event. Only confirmed registrations count, unless a name says otherwise. */
export const eventStatisticsSchema = z.object({
  registrations: countSchema,
  /** One for each ticket. */
  people: countSchema,
  unpaidRegistrations: countSchema,
  incomePaisa: amountSchema,
  /** Every day of the period in Bangladesh time, oldest first, including the empty ones. */
  days: z.array(z.object({ day: z.iso.date(), people: countSchema, incomePaisa: amountSchema })),
  ticketTypes: z.array(
    ticketTypeSchema
      .pick({ id: true, nameBn: true, nameEn: true, capacity: true })
      .extend({ sold: countSchema, incomePaisa: amountSchema }),
  ),
  /** The largest first. */
  paymentMethods: z
    .array(
      z.object({ method: paymentMethodSchema, payments: countSchema, incomePaisa: countSchema }),
    )
    .nullable(),
  /** What the committee has to order. */
  goodies: z.array(
    goodySchema.pick({ nameBn: true, nameEn: true }).extend({
      total: countSchema,
      /** From small to large. Empty for a goody without sizes. */
      sizes: z.array(z.object({ size: clothingSizeSchema, count: countSchema })),
    }),
  ),
});
export type EventStatistics = z.infer<typeof eventStatisticsSchema>;

import { z } from "zod";

/** A logged-in guest, as their own screens see them. */
export const guestProfileSchema = z.object({
  id: z.uuid(),
  /** Empty until the guest fills in their profile or registers for an event. */
  name: z.string().nullable(),
  phone: z.string(),
  email: z.string().nullable(),
});
export type GuestProfile = z.infer<typeof guestProfileSchema>;

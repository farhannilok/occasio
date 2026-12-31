import "server-only";
import {
  type Event,
  type EventWithTickets,
  eventSchema,
  eventWithTicketsSchema,
  type StaffProfile,
  staffProfileSchema,
} from "@occasio/contracts";
import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { readFromApi } from "./server";

/** Null when no staff member is logged in. */
export const readStaff = cache(async (): Promise<StaffProfile | null> => {
  const response = await readFromApi("/staff/me");
  return response.ok ? staffProfileSchema.parse(await response.json()) : null;
});

/**
 * Sends anyone who is not logged in to the login page. This is for comfort only: the API
 * checks the login and permissions again on every single request.
 */
export async function requireStaff(): Promise<StaffProfile> {
  return (await readStaff()) ?? redirect("/admin/login");
}

export async function readStaffEvents(): Promise<Event[]> {
  const response = await readFromApi("/staff/events");
  if (!response.ok) throw new Error(`Could not read the events: ${response.status}`);
  return z.array(eventSchema).parse(await response.json());
}

/** Null when this organization has no such event. */
export async function readStaffEvent(eventId: string): Promise<EventWithTickets | null> {
  if (!z.uuid().safeParse(eventId).success) return null;
  const response = await readFromApi(`/staff/events/${eventId}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Could not read the event: ${response.status}`);
  return eventWithTicketsSchema.parse(await response.json());
}

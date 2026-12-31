import "server-only";
import {
  type Event,
  type EventStatistics,
  type EventWithTickets,
  eventSchema,
  eventStatisticsSchema,
  eventWithTicketsSchema,
  type GateCounts,
  type GuestList,
  type GuestListQuery,
  gateCountsSchema,
  guestListSchema,
  type StaffMember,
  type StaffProfile,
  type StaffRegistration,
  staffMemberSchema,
  staffProfileSchema,
  staffRegistrationSchema,
} from "@occasio/contracts";
import { isNotLoggedIn, readFromApi } from "@occasio/web/server";
import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { toSearchParams } from "@/staff/guest-list-path";

/** Works before a temporary password was replaced, unlike all other staff pages. */
export const PASSWORD_PATH = "/admin/password";

/** Null when no staff member is logged in. */
export const readStaff = cache(async (): Promise<StaffProfile | null> => {
  const response = await readFromApi("/staff/me");
  if (isNotLoggedIn(response)) return null;
  if (!response.ok) throw new Error(`Could not read the staff member: ${response.status}`);
  return staffProfileSchema.parse(await response.json());
});

/**
 * Sends anyone who is not logged in to the login page. This is for comfort only: the API
 * checks the login and permissions again on every single request.
 */
export async function requireStaff(): Promise<StaffProfile> {
  const staff = (await readStaff()) ?? redirect("/admin/login");
  if (staff.mustChangePassword) redirect(PASSWORD_PATH);
  return staff;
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

export async function readEventStatistics(eventId: string): Promise<EventStatistics> {
  const response = await readFromApi(`/staff/events/${eventId}/statistics`);
  if (!response.ok) throw new Error(`Could not read the statistics: ${response.status}`);
  return eventStatisticsSchema.parse(await response.json());
}

export async function readGateCounts(eventId: string): Promise<GateCounts> {
  const response = await readFromApi(`/staff/gate/events/${eventId}`);
  if (!response.ok) throw new Error(`Could not read the gate: ${response.status}`);
  return gateCountsSchema.parse(await response.json());
}

export async function readGuestList(query: GuestListQuery): Promise<GuestList> {
  const response = await readFromApi(`/staff/registrations?${toSearchParams(query)}`);
  if (!response.ok) throw new Error(`Could not read the guest list: ${response.status}`);
  return guestListSchema.parse(await response.json());
}

/** Null when this organization has no such registration. */
export async function readStaffRegistration(
  registrationId: string,
): Promise<StaffRegistration | null> {
  if (!z.uuid().safeParse(registrationId).success) return null;
  const response = await readFromApi(`/staff/registrations/${registrationId}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Could not read the registration: ${response.status}`);
  return staffRegistrationSchema.parse(await response.json());
}

export async function readMembers(): Promise<StaffMember[]> {
  const response = await readFromApi("/staff/members");
  if (!response.ok) throw new Error(`Could not read the staff: ${response.status}`);
  return z.array(staffMemberSchema).parse(await response.json());
}

/** Null when this organization has no such staff member. */
export async function readMember(memberId: string): Promise<StaffMember | null> {
  if (!z.uuid().safeParse(memberId).success) return null;
  const response = await readFromApi(`/staff/members/${memberId}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Could not read the staff member: ${response.status}`);
  return staffMemberSchema.parse(await response.json());
}

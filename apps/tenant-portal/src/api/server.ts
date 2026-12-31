import "server-only";
import {
  apiErrorSchema,
  type Event,
  type EventWithTickets,
  eventSchema,
  eventWithTicketsSchema,
  type GuestProfile,
  guestProfileSchema,
  type Organization,
  organizationSchema,
  type Registration,
  registrationSchema,
} from "@occasio/contracts";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { loginPathFor } from "@/login/next-path";
import { API_URL } from "./api-url";

/** Asks the API on the visitor's behalf, passing on who they are and which site they see. */
export async function readFromApi(path: string): Promise<Response> {
  const visitor = await headers();
  return fetch(`${API_URL}/api${path}`, {
    cache: "no-store",
    headers: {
      "X-Forwarded-Host": visitor.get("host") ?? "",
      "X-Forwarded-For": visitor.get("x-forwarded-for") ?? "",
      Cookie: visitor.get("cookie") ?? "",
    },
  });
}

/**
 * True for a missing login, and at an address without an organization. Any other failure
 * is a problem of ours, and must not look as if the visitor was logged out.
 */
export function isNotLoggedIn({ status }: Response): boolean {
  return status === 401 || status === 404;
}

/** Null when no active organization uses this address. */
// "cache" shares one answer between all parts of the page being built.
export const readOrganization = cache(async (): Promise<Organization | null> => {
  const response = await readFromApi("/organization");
  if (response.ok) return organizationSchema.parse(await response.json());

  const error = apiErrorSchema.parse(await response.json());
  if (error.code === "ORGANIZATION_UNAVAILABLE") return null;
  throw new Error(`Could not read the organization: ${error.code}`);
});

/** Null when nobody is logged in. */
export const readGuest = cache(async (): Promise<GuestProfile | null> => {
  const response = await readFromApi("/guest/me");
  if (isNotLoggedIn(response)) return null;
  if (!response.ok) throw new Error(`Could not read the guest: ${response.status}`);
  return guestProfileSchema.parse(await response.json());
});

export async function readEvents(): Promise<Event[]> {
  const response = await readFromApi("/events");
  if (!response.ok) throw new Error(`Could not read the events: ${response.status}`);
  return z.array(eventSchema).parse(await response.json());
}

/** Null when there is no published event at this address. */
export const readEvent = cache(async (slug: string): Promise<EventWithTickets | null> => {
  const response = await readFromApi(`/events/${encodeURIComponent(slug)}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Could not read the event: ${response.status}`);
  return eventWithTicketsSchema.parse(await response.json());
});

/** Sends a visitor who is not logged in to the login page, and back here afterwards. */
export async function requireGuest(currentPath: string): Promise<GuestProfile> {
  return (await readGuest()) ?? redirect(loginPathFor(currentPath));
}

/** The registrations of the logged-in guest. Empty when nobody is logged in. */
export async function readRegistrations(): Promise<Registration[]> {
  if (!(await readGuest())) return [];
  const response = await readFromApi("/registrations");
  if (!response.ok) throw new Error(`Could not read the registrations: ${response.status}`);
  return z.array(registrationSchema).parse(await response.json());
}

/** Null when this guest has no such registration. */
export async function readRegistration(registrationId: string): Promise<Registration | null> {
  if (!z.uuid().safeParse(registrationId).success) return null;
  const response = await readFromApi(`/registrations/${registrationId}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Could not read the registration: ${response.status}`);
  return registrationSchema.parse(await response.json());
}

/** The organization's own web address, for links that are opened from elsewhere. */
export async function readSiteAddress(): Promise<URL> {
  const visitor = await headers();
  const protocol = visitor.get("x-forwarded-proto")?.split(",")[0] ?? "http";
  return new URL(`${protocol}://${visitor.get("host")}`);
}

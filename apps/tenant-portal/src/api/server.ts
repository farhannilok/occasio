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
} from "@occasio/contracts";
import { headers } from "next/headers";
import { cache } from "react";
import { z } from "zod";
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
  return response.ok ? guestProfileSchema.parse(await response.json()) : null;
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

import "server-only";
import {
  type ListedOrganization,
  listedOrganizationSchema,
  type ManagedOrganization,
  managedOrganizationSchema,
  type PlatformAdmin,
  platformAdminSchema,
} from "@occasio/contracts";
import { isNotLoggedIn, readFromApi, readSiteAddress } from "@occasio/web/server";
import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";

/** Null when nobody is logged in. */
export const readAdmin = cache(async (): Promise<PlatformAdmin | null> => {
  const response = await readFromApi("/platform/me");
  if (isNotLoggedIn(response)) return null;
  if (!response.ok) throw new Error(`Could not read the admin: ${response.status}`);
  return platformAdminSchema.parse(await response.json());
});

/**
 * Sends anyone who is not logged in to the login page. This is for comfort only: the API
 * checks the login again on every single request.
 */
export async function requireAdmin(): Promise<PlatformAdmin> {
  const admin = (await readAdmin()) ?? redirect("/login");
  if (admin.mustChangePassword) redirect("/password");
  return admin;
}

export async function readOrganizations(): Promise<ListedOrganization[]> {
  const response = await readFromApi("/platform/organizations");
  if (!response.ok) throw new Error(`Could not read the organizations: ${response.status}`);
  return z.array(listedOrganizationSchema).parse(await response.json());
}

/** Null when there is no such organization. */
export async function readOrganization(
  organizationId: string,
): Promise<ManagedOrganization | null> {
  if (!z.uuid().safeParse(organizationId).success) return null;
  const response = await readFromApi(`/platform/organizations/${organizationId}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Could not read the organization: ${response.status}`);
  return managedOrganizationSchema.parse(await response.json());
}

/** What follows the name of an organization in its address: "occasio.io". */
export async function readSiteDomain(): Promise<string> {
  const { host } = await readSiteAddress();
  // On a developer's computer, each portal has a port of its own.
  return host.replace(/^admin\./, "").replace(/:3200$/, ":3100");
}

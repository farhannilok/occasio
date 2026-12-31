import "server-only";
import { headers } from "next/headers";
import { API_URL } from "../next-config";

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
 * True for a missing login, and at an address that does not exist. Any other failure is a
 * problem of ours, and must not look as if the visitor was logged out.
 */
export function isNotLoggedIn({ status }: Response): boolean {
  return status === 401 || status === 404;
}

/** The web address the visitor is at, for links that are opened from elsewhere. */
export async function readSiteAddress(): Promise<URL> {
  const visitor = await headers();
  const protocol = visitor.get("x-forwarded-proto")?.split(",")[0] ?? "http";
  return new URL(`${protocol}://${visitor.get("host")}`);
}

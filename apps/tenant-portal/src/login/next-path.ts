/** The login address that brings the guest back to a page afterwards. */
export function loginPathFor(nextPath: string): string {
  return `/login?next=${encodeURIComponent(nextPath)}`;
}

/**
 * Accepts only a page of this site. Otherwise someone could share a login link of ours
 * that ends on a fake copy of the site: /login?next=https://…
 */
export function readNextPath(next: string | string[] | undefined): string {
  if (typeof next !== "string") return "/";
  const base = "http://this-site";
  const url = URL.canParse(next, base) ? new URL(next, base) : null;
  // A path that starts with two slashes is the address of another site: "//evil.example".
  if (url?.origin !== base || url.pathname.startsWith("//")) return "/";
  return url.pathname + url.search;
}

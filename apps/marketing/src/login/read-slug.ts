import { slugSchema } from "@occasio/contracts";

/**
 * Accepts what people really have at hand: only the name, "adsn", or the whole address
 * copied from their browser. Null when no organization could have such an address.
 */
export function readSlug(typed: string, siteDomain: string): string | null {
  const address = typed
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[/?#].*$/, "");
  const suffix = `.${siteDomain}`;
  const name = address.endsWith(suffix) ? address.slice(0, -suffix.length) : address;
  return slugSchema.safeParse(name).data ?? null;
}

import { readSiteAddress } from "@occasio/web/server";
import type { MetadataRoute } from "next";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { origin } = await readSiteAddress();
  return [{ url: `${origin}/` }, { url: `${origin}/login` }];
}

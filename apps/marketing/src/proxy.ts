import { addContentPolicy } from "@occasio/web/content-policy";

export const proxy = addContentPolicy;

export const config = {
  matcher: ["/((?!_next/static|_next/image|icon.svg|opengraph-image|robots.txt|sitemap.xml).*)"],
};

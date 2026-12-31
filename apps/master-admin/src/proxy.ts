import { addContentPolicy } from "@occasio/web/content-policy";

export const proxy = addContentPolicy;

export const config = {
  matcher: ["/((?!api/|_next/static|_next/image|icon.svg).*)"],
};

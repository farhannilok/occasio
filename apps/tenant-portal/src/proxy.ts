import { type NextRequest, NextResponse } from "next/server";

/** For the few scripts we add ourselves. */
export const NONCE_HEADER = "x-nonce";

const isDevelopment = process.env.NODE_ENV === "development";

/**
 * Tells the browser to run only scripts carrying this request's random code. If someone
 * ever manages to slip a script into a page, for example through an event description,
 * the browser refuses to run it.
 */
export function proxy(request: NextRequest): NextResponse {
  const nonce = crypto.randomUUID();
  const policy = [
    "default-src 'self'",
    // Next.js needs "eval" and a web socket for live reload, during development only.
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${isDevelopment ? " 'unsafe-eval'" : ""}`,
    `connect-src 'self'${isDevelopment ? " ws:" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    // No other site may show ours inside itself and trick people into clicking.
    "frame-ancestors 'none'",
  ].join("; ");

  // Next.js finds the code in the request header and adds it to its own scripts.
  const requestHeaders = new Headers(request.headers);
  requestHeaders.set("Content-Security-Policy", policy);
  requestHeaders.set(NONCE_HEADER, nonce);
  const response = NextResponse.next({ request: { headers: requestHeaders } });
  response.headers.set("Content-Security-Policy", policy);
  return response;
}

export const config = {
  matcher: ["/((?!api/|_next/static|_next/image|icon.svg).*)"],
};

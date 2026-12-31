import path from "node:path";
import type { NextConfig } from "next";

/** Where a portal's server reaches the API. Visitors never see or use this address. */
export const API_URL = process.env.API_URL ?? "http://127.0.0.1:4000";

/** The same for every portal. Give the browser features that this one uses, or "()" for none. */
export function createNextConfig({ camera }: { camera: "()" | "(self)" }): NextConfig {
  return {
    turbopack: { root: path.join(import.meta.dirname, "../../..") },
    transpilePackages: ["@occasio/ui", "@occasio/web"],
    poweredByHeader: false,
    allowedDevOrigins: ["*.localhost"],

    // The browser only ever talks to the portal's own address, which passes /api on.
    // Cookies then stay on that address, and no other site needs to be allowed in.
    rewrites: async () => [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }],

    headers: async () => [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: `camera=${camera}, microphone=(), geolocation=()`,
          },
        ],
      },
    ],
  };
}

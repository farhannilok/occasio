import path from "node:path";
import type { NextConfig } from "next";
import { API_URL } from "./api/api-url";

const ROOT = path.join(import.meta.dirname, "../../..");

/** The same for every portal. Give the browser features that this one uses, or "()" for none. */
export function createNextConfig({ camera }: { camera: "()" | "(self)" }): NextConfig {
  return {
    turbopack: { root: ROOT },
    transpilePackages: ["@occasio/ui", "@occasio/web"],
    poweredByHeader: false,
    // Packs what the server needs into one small folder, for the Dockerfile only.
    output: process.env.NEXT_OUTPUT === "standalone" ? "standalone" : undefined,
    outputFileTracingRoot: ROOT,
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

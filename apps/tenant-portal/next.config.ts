import path from "node:path";
import type { NextConfig } from "next";
import { API_URL } from "./src/api/api-url";

const repositoryRoot = path.join(import.meta.dirname, "../..");

const nextConfig: NextConfig = {
  turbopack: { root: repositoryRoot },
  transpilePackages: ["@occasio/ui"],
  poweredByHeader: false,
  allowedDevOrigins: ["*.localhost"],

  // The browser only ever talks to the organization's own address, which passes /api
  // on. Cookies then stay on that address, and no other site needs to be allowed in.
  rewrites: async () => [{ source: "/api/:path*", destination: `${API_URL}/api/:path*` }],

  headers: async () => [
    {
      source: "/:path*",
      headers: [
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
        // The camera is for the ticket scanner at the gate.
        { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
      ],
    },
  ],
};

export default nextConfig;

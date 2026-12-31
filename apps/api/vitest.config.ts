import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: {
    globalSetup: "./test/test-services.ts",
    // Longer than START_TIMEOUT_MS in start-api.ts, so that one gets to explain what failed.
    hookTimeout: 40_000,
  },
});

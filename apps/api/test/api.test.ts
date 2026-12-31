import { once } from "node:events";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { spawnApi, startApi } from "./start-api.js";

describe("the running API", () => {
  let api: Awaited<ReturnType<typeof startApi>>;

  beforeAll(async () => {
    api = await startApi(4101);
  });
  afterAll(() => api.stop());

  it("reports that it is healthy, with safe headers", async () => {
    const response = await fetch(`${api.url}/health`);
    expect(await response.json()).toEqual({ status: "ok" });
    expect(response.headers.get("x-powered-by")).toBeNull();
    expect(response.headers.get("x-content-type-options")).toBe("nosniff");
  });

  it("answers an unknown address with a code and no internal details", async () => {
    const response = await fetch(`${api.url}/missing`);
    expect(response.status).toBe(404);
    expect(await response.json()).toEqual({ code: "NOT_FOUND" });
  });

  it.each([
    ["broken", "{not json"],
    ["oversized", JSON.stringify({ text: "x".repeat(200_000) })],
  ])("rejects a %s body", async (_description, body) => {
    const response = await fetch(`${api.url}/health`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
    });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ code: "VALIDATION_FAILED" });
  });
});

describe("starting in production", () => {
  it("stops at once when demo payments are on", async () => {
    const api = spawnApi({ APP_ENV: "production", DEMO_PAYMENTS: "true", PORT: "4102" });
    const [exitCode] = await once(api, "exit");
    expect(exitCode).toBe(1);
  });
});

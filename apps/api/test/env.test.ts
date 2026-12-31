import { describe, expect, it } from "vitest";
import { readEnv } from "../src/config/env.js";

const databaseUrls = {
  DATABASE_APP_URL: "postgres://app@localhost/occasio",
  DATABASE_PLATFORM_URL: "postgres://platform@localhost/occasio",
};

describe("readEnv", () => {
  it("keeps demo shortcuts off unless they are switched on", () => {
    const env = readEnv({ ...databaseUrls, APP_ENV: "production" });
    expect(env.DEMO_PAYMENTS).toBe(false);
    expect(env.SHOW_LOGIN_CODES).toBe(false);
  });

  it.each(["DEMO_PAYMENTS", "SHOW_LOGIN_CODES"])("refuses %s in production", (shortcut) => {
    expect(() => readEnv({ ...databaseUrls, APP_ENV: "production", [shortcut]: "true" })).toThrow(
      shortcut,
    );
    expect(() => readEnv({ ...databaseUrls, APP_ENV: "demo", [shortcut]: "true" })).not.toThrow();
  });

  it("refuses to guess which environment it is in", () => {
    expect(() => readEnv(databaseUrls)).toThrow("APP_ENV");
  });

  it("names a wrong setting without printing its value", () => {
    const readWrongUrl = () =>
      readEnv({ ...databaseUrls, APP_ENV: "demo", DATABASE_APP_URL: "secret-value" });
    expect(readWrongUrl).toThrow("DATABASE_APP_URL");
    expect(readWrongUrl).not.toThrow("secret-value");
  });
});

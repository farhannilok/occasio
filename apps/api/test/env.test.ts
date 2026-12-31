import { describe, expect, it } from "vitest";
import { readEnv } from "../src/config/env.js";

describe("readEnv", () => {
  it("keeps demo shortcuts off unless they are switched on", () => {
    const env = readEnv({ APP_ENV: "production" });
    expect(env.DEMO_PAYMENTS).toBe(false);
    expect(env.SHOW_LOGIN_CODES).toBe(false);
  });

  it.each(["DEMO_PAYMENTS", "SHOW_LOGIN_CODES"])("refuses %s in production", (shortcut) => {
    expect(() => readEnv({ APP_ENV: "production", [shortcut]: "true" })).toThrow(shortcut);
    expect(() => readEnv({ APP_ENV: "demo", [shortcut]: "true" })).not.toThrow();
  });

  it("refuses to guess which environment it is in", () => {
    expect(() => readEnv({})).toThrow("APP_ENV");
  });

  it("never prints the value of a wrong setting", () => {
    expect(() => readEnv({ APP_ENV: "secret-value" })).not.toThrow("secret-value");
  });
});

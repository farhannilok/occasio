import { describe, expect, it } from "vitest";
import {
  DEFAULT_PERMISSIONS,
  newPasswordSchema,
  passwordLoginSchema,
  verifyLoginCodeSchema,
} from "../src/index.js";

const CHALLENGE_ID = "3f0f3c1e-6f0e-4c55-9a53-0d6f7c1d2b3a";

describe("verifyLoginCodeSchema", () => {
  it("accepts a code typed in Bangla digits", () => {
    const login = verifyLoginCodeSchema.parse({ challengeId: CHALLENGE_ID, code: "১২৩৪৫৬" });
    expect(login.code).toBe("123456");
  });

  it.each(["12345", "1234567", "12a456"])("rejects the code %s", (code) => {
    expect(verifyLoginCodeSchema.safeParse({ challengeId: CHALLENGE_ID, code }).success).toBe(
      false,
    );
  });
});

describe("passwords", () => {
  it("refuses new passwords that are too short or too long", () => {
    expect(newPasswordSchema.safeParse("short").success).toBe(false);
    expect(newPasswordSchema.safeParse("x".repeat(129)).success).toBe(false);
  });

  it("does not reveal the length rule at login", () => {
    const login = { identifier: "01711223344", password: "short" };
    expect(passwordLoginSchema.safeParse(login).success).toBe(true);
  });
});

describe("DEFAULT_PERMISSIONS", () => {
  it("keeps payment data away from moderators and gate staff", () => {
    expect(DEFAULT_PERMISSIONS.moderator).not.toContain("payments.view");
    expect(DEFAULT_PERMISSIONS.gate).toEqual(["tickets.check_in"]);
  });
});

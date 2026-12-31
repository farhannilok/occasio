import { describe, expect, it } from "vitest";
import { newPasswordSchema } from "../src/index.js";

describe("newPasswordSchema", () => {
  it.each(["blue-mango-42", "Rickshaw9 rain", "আমার সোনার বাংলা"])("accepts %s", (password) => {
    expect(newPasswordSchema.safeParse(password).success).toBe(true);
  });

  it.each(["short1", "x9".repeat(65)])("refuses a wrong length: %s", (password) => {
    expect(newPasswordSchema.safeParse(password).success).toBe(false);
  });

  it.each(["12345678", "01711223344", "Password@2027", "bangladesh71", "QWERTY123", "aaaaaaaa1"])(
    "refuses the easy guess %s",
    (password) => {
      expect(newPasswordSchema.safeParse(password).success).toBe(false);
    },
  );
});

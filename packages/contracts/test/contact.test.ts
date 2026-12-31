import { describe, expect, it } from "vitest";
import { emailSchema, identifierSchema, phoneSchema } from "../src/index.js";

describe("phoneSchema", () => {
  it.each(["01711223344", "+880 1711-223344", "8801711223344", "008801711223344", "০১৭১১-২২৩৩৪৪"])(
    "stores %s in one standard form",
    (input) => {
      expect(phoneSchema.parse(input)).toBe("+8801711223344");
    },
  );

  it.each(["", "0171122334", "01211223344", "+14155552671", "01711223344 or 1=1"])(
    "rejects %j",
    (input) => {
      expect(phoneSchema.safeParse(input).success).toBe(false);
    },
  );
});

describe("identifierSchema", () => {
  it("accepts a phone number or an email", () => {
    expect(identifierSchema.parse("০১৭১১২২৩৩৪৪")).toBe("+8801711223344");
    expect(identifierSchema.parse(" Guest@Example.com ")).toBe("guest@example.com");
  });
});

describe("emailSchema", () => {
  it("rejects text that is not an email", () => {
    expect(emailSchema.safeParse("guest@").success).toBe(false);
  });
});

import { describe, expect, it } from "vitest";
import { slugSchema } from "../src/index.js";

describe("slugSchema", () => {
  it.each(["adsn", "adsn-2027", "a1"])("accepts %s", (slug) => {
    expect(slugSchema.safeParse(slug).success).toBe(true);
  });

  it.each(["", "a", "-adsn", "adsn-", "ADSN", "ad.sn", "ad sn", "এডিএসএন", "x".repeat(41)])(
    "rejects %j",
    (slug) => {
      expect(slugSchema.safeParse(slug).success).toBe(false);
    },
  );

  it.each(["admin", "www", "pay"])("keeps %s for Occasio itself", (slug) => {
    expect(slugSchema.safeParse(slug).success).toBe(false);
  });
});

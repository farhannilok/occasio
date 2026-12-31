import { describe, expect, it } from "vitest";
import { fillMessage, getMessages, toLocale } from "../src/index.js";

describe("toLocale", () => {
  it("falls back to Bangla for a missing or unknown choice", () => {
    expect(toLocale(undefined)).toBe("bn");
    expect(toLocale("<script>")).toBe("bn");
    expect(toLocale("en")).toBe("en");
  });
});

describe("messages", () => {
  it("fills in values and leaves unknown placeholders visible", () => {
    expect(fillMessage("Wait {time}", { time: "0:45" })).toBe("Wait 0:45");
    expect(fillMessage("Wait {time}", {})).toBe("Wait {time}");
  });

  it("tells a locked-out person how long to wait in both languages", () => {
    expect(getMessages("bn").errors.ACCOUNT_LOCKED).toContain("{time}");
    expect(getMessages("en").errors.ACCOUNT_LOCKED).toContain("{time}");
  });
});

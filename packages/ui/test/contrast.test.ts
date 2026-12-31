import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const styles = readFileSync(new URL("../src/styles.css", import.meta.url), "utf8");

/** WCAG AA, the usual standard: 4.5 for text and 3 for the edge of something you can use. */
const TEXT = 4.5;
const EDGE = 3;
const PAIRS = [
  ["foreground", "background", TEXT],
  ["card-foreground", "card", TEXT],
  ["foreground", "muted", TEXT],
  ["muted-foreground", "background", TEXT],
  ["muted-foreground", "card", TEXT],
  ["muted-foreground", "muted", TEXT],
  ["primary-foreground", "primary", TEXT],
  ["primary", "background", TEXT],
  ["primary", "card", TEXT],
  ["secondary-foreground", "secondary", TEXT],
  ["accent-foreground", "accent", TEXT],
  ["highlight-foreground", "highlight", TEXT],
  ["destructive-foreground", "destructive", TEXT],
  ["destructive", "card", TEXT],
  ["input", "card", EDGE],
  ["ring", "background", EDGE],
] as const;

type Appearance = "light" | "dark";

function readColours(theme: string, appearance: Appearance): Map<string, string> {
  const block = styles.split(`[data-theme="${theme}"] {`)[1]?.split("}")[0] ?? "";
  // Either one colour, or light-dark(#ffffff, #000000).
  const lines = block.matchAll(/--([\w-]+): (?:light-dark\()?(#\w{6})(?:, (#\w{6})\))?;/g);
  return new Map(
    [...lines].map(([, name = "", light = "", dark = light]) => [
      name,
      appearance === "light" ? light : dark,
    ]),
  );
}

/** How bright a colour looks to people, from 0 to 1, by the WCAG formula. */
function brightness(colour = "#"): number {
  const [red = 0, green = 0, blue = 0] = [1, 3, 5].map((start) => {
    const value = Number.parseInt(colour.slice(start, start + 2), 16) / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

describe.each([
  ["guest", "light"],
  ["guest", "dark"],
  ["staff", "light"],
  ["staff", "dark"],
  ["platform", "dark"],
] as const)("the %s colours when %s", (theme, appearance) => {
  const colours = readColours(theme, appearance);

  it.each(PAIRS)("keep %s readable on %s", (front, back, minimum) => {
    const [darker = 0, lighter = 0] = [front, back]
      .map((name) => brightness(colours.get(name)))
      .sort((first, second) => first - second);
    expect((lighter + 0.05) / (darker + 0.05)).toBeGreaterThanOrEqual(minimum);
  });
});

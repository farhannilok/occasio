import sharp from "sharp";

type Colour = [red: number, green: number, blue: number];

export interface BannerColours {
  from: Colour;
  to: Colour;
  lights: Colour;
}

const WIDTH = 1600;
const HEIGHT = 800;
const LIGHT_COUNT = 26;

/** Festive lights out of focus, drawn here so that no photo needs a licence. */
export function drawBanner({ from, to, lights }: BannerColours): Promise<Buffer> {
  const circles = Array.from({ length: LIGHT_COUNT }, (_, index) => ({
    // The golden ratio spreads them evenly without looking like a pattern.
    x: ((index * 0.618034) % 1) * WIDTH,
    y: ((index * 0.381966 + (index % 3) * 0.21) % 1) * HEIGHT,
    radius: 34 + ((index * 53) % 90),
    strength: 0.1 + ((index * 7) % 5) * 0.05,
  }));

  const pixels = Buffer.alloc(WIDTH * HEIGHT * 3);
  for (let y = 0; y < HEIGHT; y += 1) {
    for (let x = 0; x < WIDTH; x += 1) {
      const slope = (x / WIDTH + y / HEIGHT) / 2;
      const glow = circles.reduce((sum, circle) => {
        const distance = Math.hypot(x - circle.x, y - circle.y);
        // Fades over the last few pixels, so the edges are soft.
        const cover = Math.min(1, Math.max(0, (circle.radius - distance) / 12));
        return sum + cover * circle.strength;
      }, 0);
      const mix = Math.min(0.75, glow);
      for (const [channel, start] of from.entries()) {
        const base = start + ((to[channel] ?? 0) - start) * slope;
        pixels[(y * WIDTH + x) * 3 + channel] = base + ((lights[channel] ?? 0) - base) * mix;
      }
    }
  }
  return sharp(pixels, { raw: { width: WIDTH, height: HEIGHT, channels: 3 } })
    .png()
    .toBuffer();
}

import { encode } from "uqr";

/** Draws a QR code as one shape, so it stays sharp at any size and on paper. */
export function QrCode({ text, label }: { text: string; label: string }) {
  // The white border is part of the code. Scanners need it to find the edges.
  const { data, size } = encode(text, { border: 2 });
  const squares = data.flatMap((row, y) =>
    row.flatMap((isDark, x) => (isDark ? [`M${x} ${y}h1v1h-1z`] : [])),
  );
  return (
    <svg
      viewBox={`0 0 ${size} ${size}`}
      role="img"
      aria-label={label}
      shapeRendering="crispEdges"
      className="w-full rounded-lg bg-white text-black"
    >
      <path d={squares.join("")} fill="currentColor" />
    </svg>
  );
}

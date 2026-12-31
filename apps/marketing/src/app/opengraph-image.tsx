import { ImageResponse } from "next/og";

export const alt = "Occasio";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

/**
 * The picture shown when someone shares a link to the site. It has only the logo, because
 * the tool that draws it cannot join Bangla letters correctly. It also knows nothing about
 * our styles, so the logo and the colours of the guest theme are repeated here.
 */
export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        gap: 48,
        background: "#0f5c46",
        color: "#ffffff",
        fontSize: 160,
        letterSpacing: -4,
      }}
    >
      <svg viewBox="0 0 48 48" width={200} height={200} aria-hidden="true">
        <path
          fill="#ffffff"
          fillRule="evenodd"
          d="M13 3h22a9 9 0 0 1 9 9v7a5 5 0 0 0 0 10v7a9 9 0 0 1-9 9H13a9 9 0 0 1-9-9v-7a5 5 0 0 0 0-10v-7a9 9 0 0 1 9-9Zm3 32V21a8 8 0 0 1 16 0v14Z"
        />
        <path fill="#f6ab1c" d="M16 35V21a8 8 0 0 1 7-7.94V39Z" />
      </svg>
      occasio
    </div>,
    size,
  );
}

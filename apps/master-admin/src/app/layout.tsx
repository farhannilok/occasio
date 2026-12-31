import { WebDocument } from "@occasio/web/server";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Occasio Admin",
  // Not a secret, but nobody needs to find it through a search engine.
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return <WebDocument theme="platform">{children}</WebDocument>;
}

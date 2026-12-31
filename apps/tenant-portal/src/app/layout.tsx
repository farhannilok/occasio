import { WebDocument } from "@occasio/web/server";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = { title: "Occasio" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return <WebDocument theme="guest">{children}</WebDocument>;
}

import { getMessages } from "@occasio/i18n";
import { readLocale, readSiteAddress, WebDocument } from "@occasio/web/server";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export async function generateMetadata(): Promise<Metadata> {
  const locale = await readLocale();
  const texts = getMessages(locale).marketing;
  const title = `Occasio | ${texts.pageTitle}`;
  const description = texts.introduction;
  return {
    metadataBase: await readSiteAddress(),
    title,
    description,
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      siteName: "Occasio",
      url: "/",
      title,
      description,
      locale: locale === "bn" ? "bn_BD" : "en_US",
    },
    twitter: { card: "summary_large_image" },
  };
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return <WebDocument theme="guest">{children}</WebDocument>;
}

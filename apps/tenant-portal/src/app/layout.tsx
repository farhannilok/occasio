import { fontVariables } from "@occasio/ui/fonts";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { LocaleProvider } from "@/locale/locale-provider";
import { readLocale } from "@/locale/read-locale";
import "./globals.css";

export const metadata: Metadata = { title: "Occasio" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await readLocale();
  return (
    <html lang={locale} data-theme="guest" className={fontVariables}>
      <body>
        <LocaleProvider locale={locale}>{children}</LocaleProvider>
      </body>
    </html>
  );
}

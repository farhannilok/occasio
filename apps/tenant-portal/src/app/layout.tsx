import { fontVariables } from "@occasio/ui/fonts";
import type { Metadata } from "next";
import { headers } from "next/headers";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { LocaleProvider } from "@/locale/locale-provider";
import { readLocale } from "@/locale/read-locale";
import { NONCE_HEADER } from "@/proxy";
import "./globals.css";

export const metadata: Metadata = { title: "Occasio" };

export default async function RootLayout({ children }: { children: ReactNode }) {
  const locale = await readLocale();
  const nonce = (await headers()).get(NONCE_HEADER) ?? undefined;
  return (
    <html
      lang={locale}
      data-theme="guest"
      className={fontVariables}
      // next-themes adds data-appearance before React starts, so the page never flashes.
      suppressHydrationWarning
    >
      <body>
        <ThemeProvider
          attribute="data-appearance"
          storageKey="appearance"
          defaultTheme="system"
          // Our own styles set it, so that printing can stay light.
          enableColorScheme={false}
          disableTransitionOnChange
          nonce={nonce}
        >
          <LocaleProvider locale={locale}>{children}</LocaleProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}

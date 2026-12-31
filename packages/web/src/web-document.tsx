import { fontVariables } from "@occasio/ui/fonts";
import { headers } from "next/headers";
import { ThemeProvider } from "next-themes";
import type { ReactNode } from "react";
import { NONCE_HEADER } from "./content-policy";
import { LocaleProvider } from "./locale/locale-provider";
import { readLocale } from "./locale/read-locale";

interface WebDocumentProps {
  /** Which colours to use. They are defined in the styles of @occasio/ui. */
  theme: "guest" | "platform";
  children: ReactNode;
}

/** What every page of a portal stands in: language, fonts, colours and dark mode. */
export async function WebDocument({ theme, children }: WebDocumentProps) {
  const locale = await readLocale();
  const nonce = (await headers()).get(NONCE_HEADER) ?? undefined;
  return (
    <html
      lang={locale}
      data-theme={theme}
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

"use server";

import { LOCALE_COOKIE, type Locale, toLocale } from "@occasio/i18n";
import { cookies } from "next/headers";

const ONE_YEAR_SECONDS = 365 * 24 * 60 * 60;

/** Next.js shows the page again in the new language by itself after this. */
export async function saveLocale(locale: Locale): Promise<void> {
  (await cookies()).set(LOCALE_COOKIE, toLocale(locale), {
    maxAge: ONE_YEAR_SECONDS,
    sameSite: "lax",
    httpOnly: true,
  });
}

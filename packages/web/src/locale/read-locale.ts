import "server-only";
import { LOCALE_COOKIE, type Locale, toLocale } from "@occasio/i18n";
import { cookies } from "next/headers";

export async function readLocale(): Promise<Locale> {
  return toLocale((await cookies()).get(LOCALE_COOKIE)?.value);
}

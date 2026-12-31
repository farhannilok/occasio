"use client";

import { DEFAULT_LOCALE, getMessages, type Locale } from "@occasio/i18n";
import { createContext, type ReactNode, useContext } from "react";

const LocaleContext = createContext<Locale>(DEFAULT_LOCALE);

export function LocaleProvider({ locale, children }: { locale: Locale; children: ReactNode }) {
  return <LocaleContext value={locale}>{children}</LocaleContext>;
}

/** For components that run in the browser. Server components call readLocale instead. */
export function useLocale() {
  const locale = useContext(LocaleContext);
  return { locale, messages: getMessages(locale) };
}

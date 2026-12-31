import { getMessages, type Locale } from "@occasio/i18n";
import { BackLink } from "./back-link";

export function BackToEvents({ locale }: { locale: Locale }) {
  return <BackLink href="/admin">{getMessages(locale).staff.allEvents}</BackLink>;
}

import { getMessages, type Locale } from "@occasio/i18n";
import { BackLink } from "@occasio/web";

export function BackToEvents({ locale }: { locale: Locale }) {
  return <BackLink href="/admin/events">{getMessages(locale).staff.allEvents}</BackLink>;
}

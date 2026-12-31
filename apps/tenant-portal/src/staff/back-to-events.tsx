import { getMessages, type Locale } from "@occasio/i18n";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export function BackToEvents({ locale }: { locale: Locale }) {
  return (
    <Link
      href="/admin"
      className="flex items-center gap-2 justify-self-start text-sm text-muted-foreground hover:text-foreground"
    >
      <ArrowLeft aria-hidden="true" className="size-4" />
      {getMessages(locale).staff.allEvents}
    </Link>
  );
}

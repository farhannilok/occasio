import { fillMessage, formatDate, getMessages, toLocaleDigits } from "@occasio/i18n";
import { ChevronRight } from "lucide-react";
import Link from "next/link";
import { readRegistrations, requireGuest } from "@/api/server";
import { chooseText } from "@/locale/choose-text";
import { readLocale } from "@/locale/read-locale";
import { type RegistrationStage, readRegistrationStage } from "@/registration/registration-stage";

const STAGE_COLOURS: Record<RegistrationStage, string> = {
  confirmed: "bg-primary text-primary-foreground",
  waitingForPayment: "bg-highlight text-highlight-foreground",
  expired: "bg-muted text-muted-foreground",
};

export default async function MyTicketsPage() {
  await requireGuest("/registrations");
  const registrations = await readRegistrations();
  const locale = await readLocale();
  const texts = getMessages(locale).registration;

  return (
    <div className="mx-auto grid max-w-2xl grid-cols-1 gap-6">
      <h1 className="text-2xl font-semibold">{texts.myTickets}</h1>
      {registrations.length === 0 && (
        <p className="rounded-2xl border border-dashed border-input p-12 text-center text-muted-foreground">
          {texts.noTickets}
        </p>
      )}
      <ul className="grid grid-cols-1 gap-3">
        {registrations.map((registration) => {
          const stage = readRegistrationStage(registration);
          return (
            <li key={registration.id}>
              <Link
                href={`/registrations/${registration.id}`}
                className="flex items-center gap-3 rounded-xl border bg-card p-4 transition-colors hover:bg-accent"
              >
                <span className="mr-auto min-w-0">
                  <span className="block font-medium">
                    {chooseText(locale, registration.event.titleBn, registration.event.titleEn)}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {formatDate(new Date(registration.event.startsAt), locale)}
                  </span>
                  <span className="block text-sm text-muted-foreground">
                    {fillMessage(texts.ticketCount, {
                      count: toLocaleDigits(String(registration.tickets.length), locale),
                    })}
                  </span>
                </span>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium ${STAGE_COLOURS[stage]}`}
                >
                  {texts[stage]}
                </span>
                <ChevronRight aria-hidden="true" className="size-4 shrink-0" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

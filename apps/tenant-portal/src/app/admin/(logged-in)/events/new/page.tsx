import { getMessages } from "@occasio/i18n";
import { redirect } from "next/navigation";
import { requireStaff } from "@/api/staff";
import { readLocale } from "@/locale/read-locale";
import { BackToEvents } from "@/staff/back-to-events";
import { EventForm } from "@/staff/event-form";

export default async function NewEventPage() {
  const staff = await requireStaff();
  if (!staff.permissions.includes("events.manage")) redirect("/admin");

  const locale = await readLocale();
  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <BackToEvents locale={locale} />
      <h1 className="text-2xl font-semibold">{getMessages(locale).staff.newEvent}</h1>
      <EventForm />
    </div>
  );
}

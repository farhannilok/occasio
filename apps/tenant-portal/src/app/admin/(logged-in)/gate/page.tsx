import { getMessages } from "@occasio/i18n";
import { ScanLine } from "lucide-react";
import { redirect } from "next/navigation";
import { readGateCounts, readStaffEvents, requireStaff } from "@/api/staff";
import { chooseEvent } from "@/dashboard/choose-event";
import { GateEventSelect } from "@/gate/gate-event-select";
import { GatePanel } from "@/gate/gate-panel";
import { readLocale } from "@/locale/read-locale";

export default async function GatePage({ searchParams }: PageProps<"/admin/gate">) {
  const staff = await requireStaff();
  if (!staff.permissions.includes("tickets.check_in")) redirect("/admin");

  const texts = getMessages(await readLocale()).gate;
  const events = await readStaffEvents();
  const event = chooseEvent(events, (await searchParams).eventId, new Date());
  if (!event) {
    return (
      <div className="grid gap-6">
        <h1 className="text-2xl font-semibold">{texts.title}</h1>
        <div className="rounded-2xl border bg-card p-12 text-center text-muted-foreground">
          <ScanLine aria-hidden="true" className="mx-auto mb-3 size-10 stroke-1" />
          {texts.noEvents}
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto grid w-full max-w-md grid-cols-1 gap-6">
      <h1 className="text-2xl font-semibold">{texts.title}</h1>
      <GateEventSelect events={events} eventId={event.id} />
      {/* The key starts afresh for another event, so no ticket of the last one stays. */}
      <GatePanel key={event.id} eventId={event.id} countsAtFirst={await readGateCounts(event.id)} />
    </div>
  );
}

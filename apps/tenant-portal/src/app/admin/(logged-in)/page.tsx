import { fillMessage, formatNumber, formatTaka, getMessages } from "@occasio/i18n";
import { ChartColumn, CircleCheck, Clock, Users, Wallet } from "lucide-react";
import { redirect } from "next/navigation";
import { readEventStatistics, readStaffEvents, requireStaff } from "@/api/staff";
import { BarList } from "@/dashboard/bar-list";
import { chooseEvent } from "@/dashboard/choose-event";
import { DailyPanel } from "@/dashboard/daily-panel";
import { DashboardEventSelect } from "@/dashboard/dashboard-event-select";
import { Figure } from "@/dashboard/figure";
import { GoodiesCount } from "@/dashboard/goodies-count";
import { chooseText } from "@/locale/choose-text";
import { readLocale } from "@/locale/read-locale";
import { GUEST_LIST_PATH } from "@/staff/guest-list-path";

export default async function DashboardPage({ searchParams }: PageProps<"/admin">) {
  const staff = await requireStaff();
  if (!staff.permissions.includes("registrations.view")) {
    // Gate staff come here to check tickets.
    redirect(staff.permissions.includes("tickets.check_in") ? "/admin/gate" : "/admin/events");
  }

  const locale = await readLocale();
  const messages = getMessages(locale);
  const texts = messages.dashboard;
  const events = await readStaffEvents();
  const event = chooseEvent(events, (await searchParams).eventId, new Date());
  if (!event) {
    return (
      <div className="grid gap-6">
        <h1 className="text-2xl font-semibold">{texts.title}</h1>
        <div className="rounded-2xl border bg-card p-12 text-center text-muted-foreground">
          <ChartColumn aria-hidden="true" className="mx-auto mb-3 size-10 stroke-1" />
          {texts.noEvents}
        </div>
      </div>
    );
  }

  const statistics = await readEventStatistics(event.id);
  const { days, incomePaisa, paymentMethods, ticketTypes } = statistics;
  const listPath = `${GUEST_LIST_PATH}?eventId=${event.id}`;
  const highestTypeIncome = Math.max(...ticketTypes.map((type) => type.incomePaisa ?? 0), 1);
  const highestMethodIncome = Math.max(
    ...(paymentMethods ?? []).map((method) => method.incomePaisa),
    1,
  );

  return (
    <div className="grid grid-cols-1 gap-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <h1 className="text-2xl font-semibold">{texts.title}</h1>
        <DashboardEventSelect events={events} eventId={event.id} />
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-[repeat(auto-fit,minmax(13rem,1fr))]">
        {incomePaisa !== null && (
          <Figure
            label={texts.income}
            value={formatTaka(incomePaisa, locale)}
            icon={Wallet}
            href={`${listPath}&status=confirmed&sort=amount`}
          />
        )}
        <Figure
          label={texts.people}
          value={formatNumber(statistics.people, locale)}
          icon={Users}
          href={`${listPath}&status=confirmed&sort=tickets`}
        />
        <Figure
          label={texts.registrations}
          value={formatNumber(statistics.registrations, locale)}
          icon={CircleCheck}
          href={`${listPath}&status=confirmed`}
        />
        <Figure
          label={texts.unpaid}
          value={formatNumber(statistics.unpaidRegistrations, locale)}
          icon={Clock}
          href={`${listPath}&status=pending`}
        />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[repeat(auto-fit,minmax(24rem,1fr))]">
        <DailyPanel
          measure="people"
          points={days.map(({ day, people }) => ({ day, value: people }))}
        />
        {incomePaisa !== null && (
          <DailyPanel
            measure="income"
            points={days.map((day) => ({ day: day.day, value: day.incomePaisa ?? 0 }))}
          />
        )}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[repeat(auto-fit,minmax(17rem,1fr))]">
        <BarList
          title={texts.placesSold}
          emptyText={texts.noTickets}
          items={ticketTypes.map((type) => ({
            key: type.id,
            name: chooseText(locale, type.nameBn, type.nameEn),
            share: type.sold / type.capacity,
            value: fillMessage(texts.sold, {
              sold: formatNumber(type.sold, locale),
              capacity: formatNumber(type.capacity, locale),
            }),
          }))}
        />
        {incomePaisa !== null && (
          <BarList
            title={texts.incomeByTicket}
            emptyText={texts.noTickets}
            items={ticketTypes
              .toSorted((first, second) => (second.incomePaisa ?? 0) - (first.incomePaisa ?? 0))
              .map((type) => ({
                key: type.id,
                name: chooseText(locale, type.nameBn, type.nameEn),
                share: (type.incomePaisa ?? 0) / highestTypeIncome,
                value: formatTaka(type.incomePaisa ?? 0, locale),
              }))}
          />
        )}
        {paymentMethods && (
          <BarList
            title={texts.paymentMethods}
            emptyText={texts.noPayments}
            items={paymentMethods.map((method) => ({
              key: method.method,
              name: messages.payment.methods[method.method],
              share: method.incomePaisa / highestMethodIncome,
              value: formatTaka(method.incomePaisa, locale),
            }))}
          />
        )}
      </div>

      <GoodiesCount goodies={statistics.goodies} locale={locale} />
    </div>
  );
}

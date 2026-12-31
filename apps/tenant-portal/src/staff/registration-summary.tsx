import type { StaffRegistration } from "@occasio/contracts";
import { formatShortDate, formatTaka, formatTime, getMessages, type Locale } from "@occasio/i18n";
import { Card } from "@occasio/ui";
import type { ReactNode } from "react";
import { chooseText } from "@/locale/choose-text";

interface RegistrationSummaryProps {
  registration: StaffRegistration;
  locale: Locale;
}

/** The event, the payment and when they happened. */
export function RegistrationSummary({ registration, locale }: RegistrationSummaryProps) {
  const messages = getMessages(locale);
  const texts = messages.guestList;
  const { event, amountPaisa, paymentMethod, createdAt, confirmedAt } = registration;

  return (
    <Card className="grid gap-4">
      <h2 className="text-lg font-semibold">{messages.registration.title}</h2>
      {amountPaisa !== null && (
        <div className="rounded-xl bg-secondary p-4 text-secondary-foreground">
          <p className="text-sm">{texts.amount}</p>
          <p className="text-2xl font-semibold">
            {amountPaisa === 0 ? messages.event.free : formatTaka(amountPaisa, locale)}
          </p>
        </div>
      )}
      <dl className="grid divide-y text-sm">
        <Row label={texts.event}>{chooseText(locale, event.titleBn, event.titleEn)}</Row>
        <Row label={texts.paidWith}>{paymentMethod && messages.payment.methods[paymentMethod]}</Row>
        <Row label={texts.registeredOn}>
          <Moment value={createdAt} locale={locale} />
        </Row>
        <Row label={texts.confirmedOn}>
          {confirmedAt && <Moment value={confirmedAt} locale={locale} />}
        </Row>
      </dl>
    </Card>
  );
}

/** Left out completely when there is nothing to show. */
function Row({ label, children }: { label: string; children: ReactNode }) {
  if (!children) return null;
  return (
    <div className="flex justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="text-right font-medium">{children}</dd>
    </div>
  );
}

function Moment({ value, locale }: { value: string; locale: Locale }) {
  const date = new Date(value);
  return (
    <time dateTime={value}>
      {formatShortDate(date, locale)}
      <span className="block font-normal text-muted-foreground">{formatTime(date, locale)}</span>
    </time>
  );
}

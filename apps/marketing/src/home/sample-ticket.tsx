import { formatDate, formatTime, getMessages, type Locale } from "@occasio/i18n";
import { CircleCheck } from "lucide-react";

const SAMPLE_START = new Date("2027-02-19T09:00:00+06:00");

/** A ticket like the ones guests receive, and the door from our logo that it opens. */
export function SampleTicket({ locale }: { locale: Locale }) {
  const { marketing: texts, ticket } = getMessages(locale);
  const facts = [
    { label: ticket.attendee, value: texts.sampleName },
    { label: ticket.type, value: texts.sampleType },
    {
      label: ticket.date,
      value: `${formatDate(SAMPLE_START, locale)}, ${formatTime(SAMPLE_START, locale)}`,
    },
    { label: ticket.venue, value: texts.sampleVenue },
  ];
  return (
    <figure className="grid w-full max-w-xl gap-3 justify-self-center">
      <div className="drop-shadow-xl">
        <div className="sample-ticket grid grid-rows-[1fr_9rem] overflow-hidden rounded-2xl bg-card text-card-foreground sm:grid-cols-[1fr_9rem] sm:grid-rows-1">
          <div className="grid gap-6 p-6 sm:p-7">
            <div className="grid gap-1">
              <p className="text-sm text-muted-foreground">{ticket.title}</p>
              <p className="text-2xl leading-snug font-semibold text-primary">
                {texts.sampleEvent}
              </p>
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 text-sm">
              {facts.map(({ label, value }) => (
                <div key={label}>
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="font-medium">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="flex items-center justify-center gap-5 border-t-2 border-dashed border-input p-4 sm:flex-col sm:gap-3 sm:border-t-0 sm:border-l-2">
            <OpenDoor />
            <p className="sample-entered flex items-center gap-1.5 text-sm font-medium text-primary">
              <CircleCheck aria-hidden="true" className="size-4 shrink-0" />
              {texts.sampleEntered}
            </p>
          </div>
        </div>
      </div>
      <figcaption className="text-center text-sm text-primary-foreground/90">
        {texts.sampleCaption}
      </figcaption>
    </figure>
  );
}

function OpenDoor() {
  return (
    <svg viewBox="14 11 20 29" aria-hidden="true" className="h-24 sm:h-28">
      <path className="fill-primary" d="M16 35V21a8 8 0 0 1 16 0v14Z" />
      <path className="sample-door fill-highlight" d="M16 35V21a8 8 0 0 1 7-7.94V39Z" />
    </svg>
  );
}

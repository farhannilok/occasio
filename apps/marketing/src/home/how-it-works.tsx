import { formatNumber, getMessages, type Locale } from "@occasio/i18n";

export function HowItWorks({ locale }: { locale: Locale }) {
  const texts = getMessages(locale).marketing;
  return (
    <section id="how-it-works" className="scroll-mt-4 px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-12">
        <h2 className="text-3xl font-semibold text-balance">{texts.howItWorks}</h2>
        <div className="grid gap-12 md:grid-cols-2 md:gap-16">
          <Steps title={texts.forOrganizers} steps={texts.organizerSteps} locale={locale} />
          <Steps title={texts.forGuests} steps={texts.guestSteps} locale={locale} />
        </div>
      </div>
    </section>
  );
}

interface StepsProps {
  title: string;
  steps: { title: string; text: string }[];
  locale: Locale;
}

function Steps({ title, steps, locale }: StepsProps) {
  return (
    <div className="grid content-start gap-6">
      <h3 className="text-xl font-semibold text-primary">{title}</h3>
      <ol className="grid">
        {steps.map((step, index) => (
          <li key={step.title} className="group grid grid-cols-[2.25rem_1fr] gap-x-4">
            <div aria-hidden="true" className="grid grid-rows-[2.25rem_1fr] justify-items-center">
              <span className="grid size-9 place-content-center rounded-full bg-secondary font-semibold text-secondary-foreground">
                {formatNumber(index + 1, locale)}
              </span>
              <span className="w-px bg-border group-last:hidden" />
            </div>
            <div className="grid gap-1 pt-1 pb-8 group-last:pb-0">
              <h4 className="text-lg font-medium">{step.title}</h4>
              <p className="text-muted-foreground">{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </div>
  );
}

import { getMessages, type Locale } from "@occasio/i18n";
import { ChevronDown } from "lucide-react";

export function Questions({ locale }: { locale: Locale }) {
  const texts = getMessages(locale).marketing;
  return (
    <section id="questions" className="scroll-mt-4 px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto grid max-w-3xl gap-8">
        <h2 className="text-3xl font-semibold text-balance">{texts.questions}</h2>
        <div className="border-t">
          {texts.questionList.map(({ question, answer }) => (
            // The browser opens and closes these by itself, even before scripts have loaded.
            <details key={question} className="group border-b">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md py-4 font-medium hover:text-primary [&::-webkit-details-marker]:hidden">
                {question}
                <ChevronDown
                  aria-hidden="true"
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180"
                />
              </summary>
              <p className="pr-8 pb-5 text-muted-foreground">{answer}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

import { fillMessage, formatNumber, getMessages, type Locale, type Messages } from "@occasio/i18n";
import { Button, Card } from "@occasio/ui";
import { Check } from "lucide-react";

/** How many guests one event may have in each package. The largest has no fixed limit. */
const GUEST_LIMITS: Record<keyof Messages["marketing"]["packageList"], number | null> = {
  small: 200,
  medium: 1000,
  large: null,
};
const PACKAGES = Object.keys(GUEST_LIMITS) as (keyof typeof GUEST_LIMITS)[];

interface PricesProps {
  /** Without a way to reach us, nobody is told to ask for the price. */
  hasContact: boolean;
  locale: Locale;
}

/** Packages differ only in size. No amounts are shown until they are decided. */
export function Prices({ hasContact, locale }: PricesProps) {
  const texts = getMessages(locale).marketing;
  return (
    <section id="prices" className="scroll-mt-4 px-4 pt-16 sm:px-6 sm:pt-24">
      <div className="mx-auto grid max-w-6xl gap-10">
        <div className="grid gap-3">
          <h2 className="text-3xl font-semibold text-balance">{texts.prices}</h2>
          <p className="max-w-2xl text-muted-foreground">{texts.pricesIntroduction}</p>
        </div>
        <ul className="grid gap-4 md:grid-cols-3">
          {PACKAGES.map((size) => {
            const limit = GUEST_LIMITS[size];
            const { name, text } = texts.packageList[size];
            return (
              <li key={size}>
                <Card className="grid h-full content-start gap-4">
                  <h3 className="text-lg font-semibold">{name}</h3>
                  <p className="text-2xl font-semibold text-primary">
                    {limit === null
                      ? texts.guestsWithoutLimit
                      : fillMessage(texts.guestsUpTo, { count: formatNumber(limit, locale) })}
                  </p>
                  <p className="text-sm text-muted-foreground">{text}</p>
                  <p className="border-t pt-4 font-medium">
                    {hasContact ? texts.priceOnRequest : texts.priceComing}
                  </p>
                </Card>
              </li>
            );
          })}
        </ul>
        <div className="grid justify-items-start gap-4">
          <h3 className="font-semibold">{texts.everyPackage}</h3>
          <ul className="grid gap-x-10 gap-y-2 sm:grid-cols-2">
            {texts.everyPackageList.map((item) => (
              <li key={item} className="flex gap-2 text-sm">
                <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-primary" />
                {item}
              </li>
            ))}
          </ul>
          {hasContact && (
            <Button asChild>
              <a href="#contact">{texts.contactUs}</a>
            </Button>
          )}
        </div>
      </div>
    </section>
  );
}

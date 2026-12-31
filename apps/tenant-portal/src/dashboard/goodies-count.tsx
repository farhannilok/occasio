import type { EventStatistics } from "@occasio/contracts";
import { formatNumber, getMessages, type Locale } from "@occasio/i18n";
import { Card } from "@occasio/ui";
import { chooseText } from "@/locale/choose-text";
import { formatSize } from "@/registration/format-size";

interface GoodiesCountProps {
  goodies: EventStatistics["goodies"];
  locale: Locale;
}

/** Tells the committee how many of each goody and size to order. */
export function GoodiesCount({ goodies, locale }: GoodiesCountProps) {
  const texts = getMessages(locale).dashboard;
  return (
    <Card className="grid gap-4">
      <div className="grid gap-1">
        <h2 className="text-lg font-semibold">{texts.goodies}</h2>
        <p className="text-sm text-muted-foreground">
          {goodies.length > 0 ? texts.goodiesHint : texts.noGoodies}
        </p>
      </div>
      {goodies.map(({ nameBn, nameEn, total, sizes }) => (
        <section key={`${nameBn} ${nameEn}`} className="grid gap-3 rounded-lg border p-4">
          <div className="flex items-baseline justify-between gap-3">
            <h3 className="font-medium wrap-anywhere">{chooseText(locale, nameBn, nameEn)}</h3>
            <p className="text-xl font-semibold">{formatNumber(total, locale)}</p>
          </div>
          {sizes.length > 0 && (
            <dl className="grid grid-cols-[repeat(auto-fill,minmax(7rem,1fr))] gap-2">
              {sizes.map(({ size, count }) => (
                <div key={size} className="rounded-md bg-secondary px-3 py-2">
                  <dt className="text-xs text-muted-foreground">{formatSize(size, locale)}</dt>
                  <dd className="font-semibold">{formatNumber(count, locale)}</dd>
                </div>
              ))}
            </dl>
          )}
        </section>
      ))}
    </Card>
  );
}

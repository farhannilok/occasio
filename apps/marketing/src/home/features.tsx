import { getMessages, type Locale, type Messages } from "@occasio/i18n";
import {
  ChartColumn,
  Gift,
  Globe,
  Languages,
  type LucideIcon,
  ScanLine,
  Timer,
  UserCog,
  Users,
} from "lucide-react";

const ICONS: Record<keyof Messages["marketing"]["featureList"], LucideIcon> = {
  address: Globe,
  group: Users,
  deadline: Timer,
  gate: ScanLine,
  goodies: Gift,
  dashboard: ChartColumn,
  staff: UserCog,
  languages: Languages,
};
const FEATURES = Object.keys(ICONS) as (keyof typeof ICONS)[];

export function Features({ locale }: { locale: Locale }) {
  const texts = getMessages(locale).marketing;
  return (
    <section id="features" className="scroll-mt-4 border-y bg-card px-4 py-16 sm:px-6 sm:py-24">
      <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <div className="grid content-start gap-3">
          <h2 className="text-3xl font-semibold text-balance">{texts.features}</h2>
          <p className="max-w-md text-muted-foreground">{texts.featuresIntroduction}</p>
        </div>
        <ul className="grid gap-x-10 sm:grid-cols-2">
          {FEATURES.map((feature) => {
            const Icon = ICONS[feature];
            const { title, text } = texts.featureList[feature];
            return (
              <li key={feature} className="grid grid-cols-[1.5rem_1fr] gap-x-4 border-t py-6">
                <Icon aria-hidden="true" className="mt-0.5 size-6 stroke-[1.5] text-primary" />
                <div className="grid content-start gap-1">
                  <h3 className="font-semibold">{title}</h3>
                  <p className="text-sm text-muted-foreground">{text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

import { getMessages, type Locale } from "@occasio/i18n";
import { Button, Logo } from "@occasio/ui";
import { LanguageSwitch, ModeToggle } from "@occasio/web";
import Link from "next/link";

export function SiteHeader({ locale }: { locale: Locale }) {
  const { common, marketing: texts } = getMessages(locale);
  const links = [
    { href: "#how-it-works", label: texts.howItWorks },
    { href: "#features", label: texts.features },
    { href: "#prices", label: texts.prices },
    { href: "#questions", label: texts.questions },
  ];
  return (
    <header className="border-b bg-card px-3 sm:px-6">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-1">
        <Link href="/" className="mr-auto rounded-md">
          <Logo />
        </Link>
        <nav aria-label={texts.menu} className="mr-4 hidden gap-6 text-sm md:flex">
          {links.map(({ href, label }) => (
            <a key={href} href={href} className="text-muted-foreground hover:text-foreground">
              {label}
            </a>
          ))}
        </nav>
        <LanguageSwitch />
        {/* The smallest phones have no room for it, and follow the device's own setting. */}
        <div className="max-[379px]:hidden">
          <ModeToggle />
        </div>
        <Button asChild size="sm" className="min-[380px]:ml-1">
          <Link href="/login">{common.logIn}</Link>
        </Button>
      </div>
    </header>
  );
}

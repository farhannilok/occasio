import { getMessages } from "@occasio/i18n";
import { Logo } from "@occasio/ui";
import { LanguageSwitch, ModeToggle } from "@occasio/web";
import { readLocale, readSiteAddress } from "@occasio/web/server";
import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/login/login-form";

export async function generateMetadata(): Promise<Metadata> {
  const { common } = getMessages(await readLocale());
  return { title: `Occasio | ${common.logIn}`, alternates: { canonical: "/login" } };
}

export default async function LoginPage() {
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-4 p-4">
      <div className="flex items-center gap-1">
        <Link href="/" className="mr-auto rounded-md">
          <Logo />
        </Link>
        <LanguageSwitch />
        <ModeToggle />
      </div>
      <LoginForm siteDomain={await readSiteDomain()} />
    </main>
  );
}

/** What follows the name of an organization in its address: "occasio.io". */
async function readSiteDomain(): Promise<string> {
  const { host } = await readSiteAddress();
  // On a developer's computer, each portal has a port of its own.
  return host.replace(/^www\./, "").replace(/:3300$/, ":3100");
}

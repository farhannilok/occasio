import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { readGuest, readOrganization } from "@/api/server";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import { chooseText } from "@/locale/choose-text";
import { readLocale } from "@/locale/read-locale";

export async function generateMetadata(): Promise<Metadata> {
  const organization = await readOrganization();
  if (!organization) return {};
  return { title: chooseText(await readLocale(), organization.nameBn, organization.nameEn) };
}

/** Everything that belongs to one organization. Other addresses end at not-found. */
export default async function OrganizationLayout({ children }: { children: ReactNode }) {
  const organization = await readOrganization();
  if (!organization) notFound();

  const locale = await readLocale();
  return (
    <div className="flex min-h-dvh flex-col print:block print:min-h-0">
      <SiteHeader organization={organization} guest={await readGuest()} locale={locale} />
      <main className="mx-auto w-full max-w-5xl grow px-4 py-8 sm:px-6 sm:py-12 has-data-centered:grid has-data-centered:place-items-center print:max-w-none print:p-0">
        {children}
      </main>
      <SiteFooter organization={organization} locale={locale} />
    </div>
  );
}

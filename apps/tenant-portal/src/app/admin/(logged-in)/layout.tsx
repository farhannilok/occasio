import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { readOrganization } from "@/api/server";
import { requireStaff } from "@/api/staff";
import { chooseText } from "@/locale/choose-text";
import { readLocale } from "@/locale/read-locale";
import { StaffHeader } from "@/staff/staff-header";

export default async function LoggedInLayout({ children }: { children: ReactNode }) {
  const staff = await requireStaff();
  const organization = await readOrganization();
  if (!organization) notFound();

  const locale = await readLocale();
  return (
    <>
      <StaffHeader
        organizationName={chooseText(locale, organization.nameBn, organization.nameEn)}
        staff={staff}
        locale={locale}
      />
      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">{children}</main>
    </>
  );
}

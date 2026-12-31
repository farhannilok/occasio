import { notFound, redirect } from "next/navigation";
import { readOrganization } from "@/api/server";
import { readStaff } from "@/api/staff";
import { LanguageSwitch } from "@/components/language-switch";
import { OrganizationLogo } from "@/components/organization-logo";
import { chooseText } from "@/locale/choose-text";
import { readLocale } from "@/locale/read-locale";
import { StaffLoginForm } from "@/staff/staff-login-form";

export default async function StaffLoginPage() {
  const organization = await readOrganization();
  if (!organization) notFound();
  if (await readStaff()) redirect("/admin");

  const locale = await readLocale();
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-4 p-4">
      <div className="flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2 font-semibold">
          <OrganizationLogo organization={organization} className="size-9" />
          <span className="truncate">
            {chooseText(locale, organization.shortNameBn, organization.shortNameEn)}
          </span>
        </div>
        <LanguageSwitch />
      </div>
      <StaffLoginForm />
    </main>
  );
}

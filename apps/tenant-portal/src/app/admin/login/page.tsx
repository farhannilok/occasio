import { notFound, redirect } from "next/navigation";
import { readOrganization } from "@/api/server";
import { readStaff } from "@/api/staff";
import { LanguageSwitch } from "@/components/language-switch";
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
        <p className="truncate font-semibold">
          {chooseText(locale, organization.nameBn, organization.nameEn)}
        </p>
        <LanguageSwitch locale={locale} />
      </div>
      <StaffLoginForm />
    </main>
  );
}

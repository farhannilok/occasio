import { getMessages } from "@occasio/i18n";
import { notFound, redirect } from "next/navigation";
import { readOrganization } from "@/api/server";
import { requireStaff } from "@/api/staff";
import { readLocale } from "@/locale/read-locale";
import { LogoPanel } from "@/staff/logo-panel";
import { OrganizationForm } from "@/staff/organization-form";

export default async function SettingsPage() {
  const staff = await requireStaff();
  if (!staff.permissions.includes("organization.manage")) redirect("/admin");
  const organization = await readOrganization();
  if (!organization) notFound();
  const locale = await readLocale();

  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <h1 className="text-2xl font-semibold">{getMessages(locale).settings.title}</h1>
      <LogoPanel organization={organization} locale={locale} />
      <OrganizationForm organization={organization} />
    </div>
  );
}

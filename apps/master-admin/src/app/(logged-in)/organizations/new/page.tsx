import { getMessages } from "@occasio/i18n";
import { BackLink } from "@occasio/web";
import { readLocale } from "@occasio/web/server";
import { readSiteDomain, requireAdmin } from "@/api/platform";
import { NewOrganizationForm } from "@/organizations/new-organization-form";
import { ORGANIZATIONS_PATH } from "@/organizations/organization-list-query";

export default async function NewOrganizationPage() {
  await requireAdmin();
  const texts = getMessages(await readLocale()).platform;
  return (
    <div className="mx-auto grid w-full max-w-3xl grid-cols-1 gap-6">
      <BackLink href={ORGANIZATIONS_PATH}>{texts.organizations}</BackLink>
      <h1 className="text-2xl font-semibold">{texts.newOrganization}</h1>
      <NewOrganizationForm siteDomain={await readSiteDomain()} />
    </div>
  );
}

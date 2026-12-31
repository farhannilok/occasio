import { getMessages } from "@occasio/i18n";
import { Button } from "@occasio/ui";
import { readLocale } from "@occasio/web/server";
import { Plus } from "lucide-react";
import Link from "next/link";
import { readOrganizations, readSiteDomain, requireAdmin } from "@/api/platform";
import {
  ORGANIZATIONS_PATH,
  organizationListQuerySchema,
  sortOrganizations,
} from "@/organizations/organization-list-query";
import { OrganizationTable } from "@/organizations/organization-table";
import { TotalFigures } from "@/organizations/total-figures";

export default async function OrganizationsPage({ searchParams }: PageProps<"/organizations">) {
  await requireAdmin();
  const query = organizationListQuerySchema.parse(await searchParams);
  const organizations = await readOrganizations();
  const locale = await readLocale();
  const texts = getMessages(locale).platform;

  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">{texts.organizations}</h1>
          <p className="text-muted-foreground">{texts.introduction}</p>
        </div>
        <Button asChild>
          <Link href={`${ORGANIZATIONS_PATH}/new`}>
            <Plus aria-hidden="true" />
            {texts.newOrganization}
          </Link>
        </Button>
      </header>
      <TotalFigures organizations={organizations} locale={locale} />
      <OrganizationTable
        organizations={sortOrganizations(organizations, query, locale)}
        query={query}
        siteDomain={await readSiteDomain()}
        locale={locale}
      />
    </div>
  );
}

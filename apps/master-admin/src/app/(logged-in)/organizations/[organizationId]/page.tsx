import { formatNumber, formatShortDate, getMessages, toLocaleDigits } from "@occasio/i18n";
import { Card } from "@occasio/ui";
import { BackLink, chooseText } from "@occasio/web";
import { readLocale } from "@occasio/web/server";
import { notFound } from "next/navigation";
import { readOrganization, readSiteDomain, requireAdmin } from "@/api/platform";
import { ORGANIZATIONS_PATH } from "@/organizations/organization-list-query";
import { OwnerForm } from "@/organizations/owner-form";
import { OwnerPasswordPanel } from "@/organizations/owner-password-panel";
import { SiteLink } from "@/organizations/site-link";
import { StatusBadge } from "@/organizations/status-badge";
import { StatusPanel } from "@/organizations/status-panel";

export default async function OrganizationPage({
  params,
}: PageProps<"/organizations/[organizationId]">) {
  await requireAdmin();
  const organization = await readOrganization((await params).organizationId);
  if (!organization) notFound();

  const locale = await readLocale();
  const messages = getMessages(locale);
  const texts = messages.platform;
  const { contactPhone, contactEmail } = organization;
  const facts = [
    { label: texts.events, value: formatNumber(organization.eventCount, locale) },
    { label: texts.registrations, value: formatNumber(organization.registrationCount, locale) },
    { label: texts.createdOn, value: formatShortDate(new Date(organization.createdAt), locale) },
    {
      label: messages.settings.contactPhone,
      value: contactPhone && toLocaleDigits(contactPhone, locale),
    },
    { label: messages.settings.contactEmail, value: contactEmail },
  ];

  return (
    <div className="mx-auto grid w-full max-w-3xl grid-cols-1 gap-6">
      <BackLink href={ORGANIZATIONS_PATH}>{texts.organizations}</BackLink>
      <header className="grid gap-1">
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-semibold wrap-anywhere">
            {chooseText(locale, organization.nameBn, organization.nameEn)}
          </h1>
          <StatusBadge status={organization.status} locale={locale} />
        </div>
        <SiteLink
          address={`${organization.slug}.${await readSiteDomain()}`}
          className="justify-self-start text-muted-foreground hover:text-foreground"
        />
      </header>
      <Card>
        <dl className="grid gap-4 sm:grid-cols-3">
          {facts.map(({ label, value }) => (
            <div key={label}>
              <dt className="text-sm text-muted-foreground">{label}</dt>
              <dd className="font-medium wrap-anywhere">{value ?? "–"}</dd>
            </div>
          ))}
        </dl>
      </Card>
      <OwnerForm organizationId={organization.id} owner={organization.owner} />
      <OwnerPasswordPanel organizationId={organization.id} owner={organization.owner} />
      <StatusPanel organizationId={organization.id} status={organization.status} />
    </div>
  );
}

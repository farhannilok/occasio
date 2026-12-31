import type { Organization } from "@occasio/contracts";
import { getMessages, type Locale } from "@occasio/i18n";
import { Card } from "@occasio/ui";
import { OrganizationLogo } from "@/components/organization-logo";
import { ImageUpload } from "@/form/image-upload";

export function LogoPanel({
  organization,
  locale,
}: {
  organization: Organization;
  locale: Locale;
}) {
  const texts = getMessages(locale).settings;
  return (
    <Card className="grid gap-4">
      <h2 className="text-lg font-semibold">{texts.logo}</h2>
      <ImageUpload
        path="/staff/organization/logo"
        label={texts.logo}
        hint={texts.logoHint}
        preview={
          organization.logoImageId && (
            <OrganizationLogo
              organization={organization}
              className="size-24 rounded-xl border border-dashed border-input p-2"
            />
          )
        }
      />
    </Card>
  );
}

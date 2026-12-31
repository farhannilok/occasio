import { getMessages } from "@occasio/i18n";
import { MessagePage } from "@occasio/web";
import { readLocale } from "@occasio/web/server";
import { readOrganization } from "@/api/server";

export default async function NotFoundPage() {
  const { errors } = getMessages(await readLocale());
  const hasOrganization = (await readOrganization()) !== null;
  return (
    <MessagePage message={hasOrganization ? errors.NOT_FOUND : errors.ORGANIZATION_UNAVAILABLE} />
  );
}

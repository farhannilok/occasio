import { getMessages } from "@occasio/i18n";
import { readOrganization } from "@/api/server";
import { MessagePage } from "@/components/message-page";
import { readLocale } from "@/locale/read-locale";

export default async function NotFoundPage() {
  const { errors } = getMessages(await readLocale());
  const hasOrganization = (await readOrganization()) !== null;
  return (
    <MessagePage message={hasOrganization ? errors.NOT_FOUND : errors.ORGANIZATION_UNAVAILABLE} />
  );
}

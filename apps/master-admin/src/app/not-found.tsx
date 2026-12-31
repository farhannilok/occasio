import { getMessages } from "@occasio/i18n";
import { MessagePage } from "@occasio/web";
import { readLocale } from "@occasio/web/server";

export default async function NotFoundPage() {
  return <MessagePage message={getMessages(await readLocale()).errors.NOT_FOUND} />;
}

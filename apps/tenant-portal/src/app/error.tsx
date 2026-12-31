"use client";

import { Button } from "@occasio/ui";
import { MessagePage } from "@/components/message-page";
import { useLocale } from "@/locale/locale-provider";

/** Shown when a page could not be built, for example because the API is not answering. */
export default function ErrorPage() {
  const { messages } = useLocale();
  return (
    <MessagePage message={messages.errors.INTERNAL_ERROR}>
      <Button onClick={() => window.location.reload()}>{messages.common.tryAgain}</Button>
    </MessagePage>
  );
}

"use client";

import type { EventWithTickets } from "@occasio/contracts";
import { Button, Card } from "@occasio/ui";
import { ExternalLink } from "lucide-react";
import { SaveResult } from "@/form/save-result";
import { useSave } from "@/form/use-save";
import { useLocale } from "@/locale/locale-provider";

export function PublishPanel({ event }: { event: EventWithTickets }) {
  const { messages } = useLocale();
  const texts = messages.staff;
  const { save, isSaving, errorMessage } = useSave();
  const isPublished = event.status === "published";

  const switchStatus = () =>
    save("PUT", `/staff/events/${event.id}/status`, {
      status: isPublished ? "draft" : "published",
    });

  return (
    <Card className="grid gap-4">
      <h2 className="text-lg font-semibold">
        {isPublished ? texts.isPublished : messages.event.draft}
      </h2>
      <p className="text-sm text-muted-foreground">
        {isPublished ? texts.publishedHint : texts.draftHint}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button
          variant={isPublished ? "outline" : "default"}
          onClick={switchStatus}
          isLoading={isSaving}
        >
          {isPublished ? texts.unpublish : texts.publish}
        </Button>
        {isPublished && (
          <Button asChild variant="ghost">
            <a href={`/events/${event.slug}`} target="_blank" rel="noreferrer">
              <ExternalLink aria-hidden="true" />
              {texts.viewPage}
            </a>
          </Button>
        )}
      </div>
      <SaveResult isSaved={false} errorMessage={errorMessage} />
    </Card>
  );
}

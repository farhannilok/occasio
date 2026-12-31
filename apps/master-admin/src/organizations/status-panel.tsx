"use client";

import type { ManagedOrganization } from "@occasio/contracts";
import { Button, Card } from "@occasio/ui";
import { ActionRow, ConfirmButton, SaveResult, useLocale, useSave } from "@occasio/web";

type Status = ManagedOrganization["status"];

interface StatusPanelProps {
  organizationId: string;
  status: Status;
}

/** Closes an organization's site, or opens it again. */
export function StatusPanel({ organizationId, status }: StatusPanelProps) {
  const texts = useLocale().messages.platform;
  const { save, isSaving, isSaved, errorMessage } = useSave();
  const change = (newStatus: Status) =>
    save("PUT", `/platform/organizations/${organizationId}/status`, { status: newStatus });

  return (
    <Card className="grid grid-cols-1 gap-5">
      <h2 className="text-lg font-semibold">{texts.site}</h2>
      {status === "active" ? (
        <ActionRow hint={texts.suspendHint}>
          <ConfirmButton
            variant="destructive"
            label={texts.suspend}
            title={texts.suspendTitle}
            description={texts.suspendDescription}
            onConfirm={() => change("suspended")}
            isLoading={isSaving}
          />
        </ActionRow>
      ) : (
        <ActionRow hint={texts.reactivateHint}>
          <Button onClick={() => change("active")} isLoading={isSaving}>
            {texts.reactivate}
          </Button>
        </ActionRow>
      )}
      <SaveResult isSaved={isSaved} errorMessage={errorMessage} />
    </Card>
  );
}

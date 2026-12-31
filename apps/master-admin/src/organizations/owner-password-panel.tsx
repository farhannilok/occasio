"use client";

import { type ManagedOrganization, temporaryPasswordSchema } from "@occasio/contracts";
import { Button, Card } from "@occasio/ui";
import {
  ActionRow,
  ConfirmButton,
  SaveResult,
  TemporaryPasswordPanel,
  useLocale,
  useSave,
} from "@occasio/web";
import { useRouter } from "next/navigation";
import { useState } from "react";

interface OwnerPasswordPanelProps {
  organizationId: string;
  owner: ManagedOrganization["owner"];
}

/** For an owner who forgot their password, or who never received the first one. */
export function OwnerPasswordPanel({ organizationId, owner }: OwnerPasswordPanelProps) {
  const router = useRouter();
  const { messages } = useLocale();
  const texts = messages.members;
  const [newPassword, setNewPassword] = useState<string | null>(null);
  const { save, isSaving, errorMessage } = useSave();

  function resetPassword() {
    save("POST", `/platform/organizations/${organizationId}/owner/password`, {}, (data) =>
      setNewPassword(temporaryPasswordSchema.parse(data).temporaryPassword),
    );
  }

  if (newPassword) {
    return (
      <TemporaryPasswordPanel name={owner.name} password={newPassword}>
        <Button
          onClick={() => {
            setNewPassword(null);
            router.refresh();
          }}
        >
          {texts.done}
        </Button>
      </TemporaryPasswordPanel>
    );
  }

  return (
    <Card className="grid grid-cols-1 gap-5">
      <h2 className="text-lg font-semibold">{messages.platform.ownerLogin}</h2>
      {owner.isLoginLocked && (
        <p className="text-sm text-destructive">{messages.platform.ownerLocked}</p>
      )}
      {owner.mustChangePassword && (
        <p className="text-sm text-muted-foreground">{messages.platform.ownerWaiting}</p>
      )}
      <ActionRow hint={texts.resetPasswordHint}>
        <ConfirmButton
          variant="outline"
          label={texts.resetPassword}
          title={texts.resetPasswordTitle}
          description={texts.resetPasswordDescription}
          onConfirm={resetPassword}
          isLoading={isSaving}
        />
      </ActionRow>
      <SaveResult isSaved={false} errorMessage={errorMessage} />
    </Card>
  );
}

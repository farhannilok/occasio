"use client";

import { type StaffMember, temporaryPasswordSchema } from "@occasio/contracts";
import { Button, Card } from "@occasio/ui";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";
import { ConfirmButton } from "@/components/confirm-button";
import { SaveResult } from "@/form/save-result";
import { useSave } from "@/form/use-save";
import { useLocale } from "@/locale/locale-provider";
import { TemporaryPasswordPanel } from "./temporary-password-panel";

type Action = "unlock" | "password" | "status";

/** Unlock the login, give a new password, or switch the account off and on. */
export function AccessPanel({ member }: { member: StaffMember }) {
  const router = useRouter();
  const { messages } = useLocale();
  const texts = messages.members;
  const [pressed, setPressed] = useState<Action>();
  const [newPassword, setNewPassword] = useState<string | null>(null);
  const { save, isSaving, isSaved, errorMessage } = useSave();
  const path = `/staff/members/${member.id}`;

  /** Every button waits, but only the pressed one shows the spinner. */
  const describe = (action: Action) => ({
    disabled: isSaving,
    isLoading: isSaving && pressed === action,
  });

  function setActive(isActive: boolean) {
    setPressed("status");
    save("PUT", `${path}/status`, { isActive });
  }

  function resetPassword() {
    setPressed("password");
    save("POST", `${path}/password`, {}, (data) =>
      setNewPassword(temporaryPasswordSchema.parse(data).temporaryPassword),
    );
  }

  if (newPassword) {
    return (
      <TemporaryPasswordPanel name={member.name} password={newPassword}>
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
      <h2 className="text-lg font-semibold">{texts.access}</h2>
      {member.isLoginLocked && (
        <Row hint={texts.lockedHint}>
          <Button
            onClick={() => {
              setPressed("unlock");
              save("POST", `${path}/unlock`);
            }}
            {...describe("unlock")}
          >
            {texts.unlock}
          </Button>
        </Row>
      )}
      {member.canBeManaged && (
        <>
          <Row hint={texts.resetPasswordHint}>
            <ConfirmButton
              variant="outline"
              label={texts.resetPassword}
              title={texts.resetPasswordTitle}
              description={texts.resetPasswordDescription}
              onConfirm={resetPassword}
              {...describe("password")}
            />
          </Row>
          {member.isActive ? (
            <Row hint={texts.switchOffHint}>
              <ConfirmButton
                variant="destructive"
                label={texts.switchOff}
                title={texts.switchOffTitle}
                description={texts.switchOffDescription}
                onConfirm={() => setActive(false)}
                {...describe("status")}
              />
            </Row>
          ) : (
            <Row hint={texts.switchOnHint}>
              <Button onClick={() => setActive(true)} {...describe("status")}>
                {texts.switchOn}
              </Button>
            </Row>
          )}
        </>
      )}
      <SaveResult isSaved={isSaved} errorMessage={errorMessage} />
    </Card>
  );
}

function Row({ hint, children }: { hint: string; children: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4">
      <p className="min-w-0 flex-1 basis-56 text-sm text-muted-foreground">{hint}</p>
      {children}
    </div>
  );
}

"use client";

import { IMAGE_MAX_BYTES, IMAGE_TYPES, type Organization } from "@occasio/contracts";
import { Button, Card } from "@occasio/ui";
import { ImageUp, Trash2 } from "lucide-react";
import { type ChangeEvent, useRef, useState } from "react";
import { OrganizationLogo } from "@/components/organization-logo";
import { SaveResult } from "@/form/save-result";
import { useSave } from "@/form/use-save";
import { useLocale } from "@/locale/locale-provider";

export function LogoPanel({ organization }: { organization: Organization }) {
  const { messages } = useLocale();
  const texts = messages.settings;
  const fileInput = useRef<HTMLInputElement>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const { save, showError, isSaving, isSaved, errorMessage } = useSave();

  function upload(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Without this, choosing the same file again would do nothing.
    event.target.value = "";
    if (!file) return;
    setIsRemoving(false);
    // Saves a pointless upload. The API checks the picture properly.
    if (!IMAGE_TYPES.includes(file.type)) showError("IMAGE_INVALID");
    else if (file.size > IMAGE_MAX_BYTES) showError("IMAGE_TOO_LARGE");
    else save("PUT", "/staff/organization/logo", file);
  }

  function remove() {
    setIsRemoving(true);
    save("DELETE", "/staff/organization/logo");
  }

  return (
    <Card className="grid gap-4">
      <h2 className="text-lg font-semibold">{texts.logo}</h2>
      <div className="flex flex-wrap items-center gap-5">
        <div className="grid size-24 shrink-0 place-content-center rounded-xl border border-dashed border-input p-2">
          {organization.logoImageId ? (
            <OrganizationLogo organization={organization} className="size-20" />
          ) : (
            <ImageUp aria-hidden="true" className="size-8 text-muted-foreground" />
          )}
        </div>
        <div className="grid gap-3">
          <p className="text-sm text-muted-foreground">{texts.logoHint}</p>
          <div className="flex flex-wrap gap-2">
            <input
              ref={fileInput}
              type="file"
              accept={IMAGE_TYPES.join(",")}
              onChange={upload}
              aria-label={texts.logo}
              className="hidden"
            />
            <Button
              variant="outline"
              onClick={() => fileInput.current?.click()}
              disabled={isSaving}
              isLoading={isSaving && !isRemoving}
            >
              <ImageUp aria-hidden="true" />
              {organization.logoImageId ? texts.changeLogo : texts.addLogo}
            </Button>
            {organization.logoImageId && (
              <Button
                variant="destructive"
                onClick={remove}
                disabled={isSaving}
                isLoading={isSaving && isRemoving}
              >
                <Trash2 aria-hidden="true" />
                {texts.removeLogo}
              </Button>
            )}
          </div>
          <SaveResult isSaved={isSaved} errorMessage={errorMessage} />
        </div>
      </div>
    </Card>
  );
}

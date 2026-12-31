"use client";

import { IMAGE_MAX_BYTES, IMAGE_TYPES } from "@occasio/contracts";
import { Button } from "@occasio/ui";
import { ImageUp, Trash2 } from "lucide-react";
import { type ChangeEvent, type ReactNode, useRef, useState } from "react";
import { useLocale } from "@/locale/locale-provider";
import { SaveResult } from "./save-result";
import { useSave } from "./use-save";

interface ImageUploadProps {
  /** Receives the picture with PUT, and removes it with DELETE. */
  path: string;
  label: string;
  hint: string;
  /** The current picture. Leave out when there is none. */
  preview?: ReactNode;
}

/** Shows a picture with buttons to add, change and remove it. Each one saves at once. */
export function ImageUpload({ path, label, hint, preview }: ImageUploadProps) {
  const { messages } = useLocale();
  const texts = messages.image;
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
    else save("PUT", path, file);
  }

  function remove() {
    setIsRemoving(true);
    save("DELETE", path);
  }

  return (
    <div className="flex flex-wrap items-center gap-5">
      {preview ?? (
        <div className="grid size-24 shrink-0 place-content-center rounded-xl border border-dashed border-input">
          <ImageUp aria-hidden="true" className="size-8 text-muted-foreground" />
        </div>
      )}
      <div className="grid gap-3">
        <p className="text-sm text-muted-foreground">{hint}</p>
        <div className="flex flex-wrap gap-2">
          <input
            ref={fileInput}
            type="file"
            accept={IMAGE_TYPES.join(",")}
            onChange={upload}
            aria-label={label}
            className="hidden"
          />
          <Button
            type="button"
            variant="outline"
            onClick={() => fileInput.current?.click()}
            disabled={isSaving}
            isLoading={isSaving && !isRemoving}
          >
            <ImageUp aria-hidden="true" />
            {preview ? texts.change : texts.add}
          </Button>
          {preview && (
            <Button
              type="button"
              variant="destructive"
              onClick={remove}
              disabled={isSaving}
              isLoading={isSaving && isRemoving}
            >
              <Trash2 aria-hidden="true" />
              {texts.remove}
            </Button>
          )}
        </div>
        <SaveResult isSaved={isSaved} errorMessage={errorMessage} />
      </div>
    </div>
  );
}

"use client";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogTitle,
  AlertDialogTrigger,
  Button,
} from "@occasio/ui";
import { Trash2 } from "lucide-react";
import { SaveResult } from "@/form/save-result";
import { useSave } from "@/form/use-save";
import { useLocale } from "@/locale/locale-provider";

/** The only way to change a photo that is already on a paid ticket. */
export function RemovePhotoButton({ registrationId }: { registrationId: string }) {
  const { messages } = useLocale();
  const texts = messages.gate;
  const { save, isSaving, isSaved, errorMessage } = useSave();

  return (
    <>
      <AlertDialog>
        <AlertDialogTrigger asChild>
          <Button variant="destructive" isLoading={isSaving} disabled={isSaving}>
            <Trash2 aria-hidden="true" />
            {texts.removePhoto}
          </Button>
        </AlertDialogTrigger>
        <AlertDialogContent>
          <AlertDialogTitle>{texts.removePhotoTitle}</AlertDialogTitle>
          <AlertDialogDescription>{texts.removePhotoDescription}</AlertDialogDescription>
          <AlertDialogFooter>
            <AlertDialogCancel>{messages.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={() => save("DELETE", `/staff/registrations/${registrationId}/photo`)}
            >
              {texts.removePhoto}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
      <SaveResult isSaved={isSaved} errorMessage={errorMessage} />
    </>
  );
}

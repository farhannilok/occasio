import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { type ApiMethod, sendToApi } from "@/api/browser";
import { useApiError } from "@/api/use-api-error";

/** Saves a change through the API, then shows the page again with the new data. */
export function useSave() {
  const router = useRouter();
  const apiError = useApiError();
  const [isSaving, startSaving] = useTransition();
  const [isSaved, setIsSaved] = useState(false);

  function save(
    method: ApiMethod,
    path: string,
    body: object,
    onSaved: (data: unknown) => void = () => router.refresh(),
  ) {
    apiError.show(null);
    setIsSaved(false);
    startSaving(async () => {
      const result = await sendToApi(path, body, method);
      if (result.error) {
        apiError.show(result.error);
        return;
      }
      setIsSaved(true);
      onSaved(result.data);
    });
  }

  return { save, isSaving, isSaved, errorMessage: apiError.message };
}

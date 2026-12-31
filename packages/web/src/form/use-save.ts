"use client";

import type { ErrorCode } from "@occasio/contracts";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { type ApiMethod, sendToApi } from "../api/browser";
import { useApiError } from "../api/use-api-error";

/** Saves a change through the API, then shows the page again with the new data. */
export function useSave() {
  const router = useRouter();
  const apiError = useApiError();
  const [isSaving, startSaving] = useTransition();
  const [isSaved, setIsSaved] = useState(false);

  function save(
    method: ApiMethod,
    path: string,
    body: object = {},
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
      // Keeps the button loading until the new data or page is on the screen.
      startSaving(() => {
        setIsSaved(true);
        onSaved(result.data);
      });
    });
  }

  /** For a problem the browser already noticed by itself. */
  function showError(code: ErrorCode) {
    setIsSaved(false);
    apiError.show({ code });
  }

  return { save, showError, isSaving, isSaved, errorMessage: apiError.message };
}

import { useRouter } from "next/navigation";
import { useTransition } from "react";
import { sendToApi } from "@/api/browser";

/** Guests and staff log in separately, so each has its own way out. */
export function useLogOut(path: "/guest/logout" | "/staff/logout") {
  const router = useRouter();
  const [isLeaving, startLeaving] = useTransition();

  const logOut = () =>
    startLeaving(async () => {
      await sendToApi(path);
      // Keeps the button loading until the new page is on the screen.
      startLeaving(() => router.refresh());
    });

  return { logOut, isLeaving };
}

import { getMessages } from "@occasio/i18n";
import { BackLink, LanguageSwitch, PasswordForm } from "@occasio/web";
import { readLocale } from "@occasio/web/server";
import { redirect } from "next/navigation";
import { readAdmin } from "@/api/platform";

/** Outside the menu, because a temporary password does not open the rest yet. */
export default async function PasswordPage() {
  const admin = (await readAdmin()) ?? redirect("/login");
  const texts = getMessages(await readLocale()).platform;
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-4 p-4">
      <div className="flex items-center justify-end">
        {!admin.mustChangePassword && (
          <div className="mr-auto">
            <BackLink href="/">{texts.organizations}</BackLink>
          </div>
        )}
        <LanguageSwitch />
      </div>
      <PasswordForm
        path="/platform/me/password"
        nextPath="/"
        isTemporary={admin.mustChangePassword}
        username={admin.email}
      />
    </main>
  );
}

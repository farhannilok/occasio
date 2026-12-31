import { getMessages } from "@occasio/i18n";
import { BackLink, LanguageSwitch, ModeToggle, PasswordForm } from "@occasio/web";
import { readLocale } from "@occasio/web/server";
import { redirect } from "next/navigation";
import { readStaff } from "@/api/staff";

/** Outside the staff menu, because a temporary password does not open the rest yet. */
export default async function PasswordPage() {
  const staff = (await readStaff()) ?? redirect("/admin/login");
  const messages = getMessages(await readLocale());
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-4 p-4">
      <div className="flex items-center justify-end gap-1">
        {!staff.mustChangePassword && (
          <div className="mr-auto">
            <BackLink href="/admin">{messages.staff.area}</BackLink>
          </div>
        )}
        <LanguageSwitch />
        <ModeToggle />
      </div>
      <PasswordForm
        path="/staff/me/password"
        nextPath="/admin"
        isTemporary={staff.mustChangePassword}
        username={staff.phone}
      />
    </main>
  );
}

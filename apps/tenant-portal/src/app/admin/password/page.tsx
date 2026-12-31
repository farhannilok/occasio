import { getMessages } from "@occasio/i18n";
import { redirect } from "next/navigation";
import { readStaff } from "@/api/staff";
import { LanguageSwitch } from "@/components/language-switch";
import { ModeToggle } from "@/components/mode-toggle";
import { readLocale } from "@/locale/read-locale";
import { PasswordForm } from "@/members/password-form";
import { BackLink } from "@/staff/back-link";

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
      <PasswordForm isTemporary={staff.mustChangePassword} username={staff.phone} />
    </main>
  );
}

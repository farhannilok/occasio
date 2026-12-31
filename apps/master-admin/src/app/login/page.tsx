import { Logo } from "@occasio/ui";
import { LanguageSwitch } from "@occasio/web";
import { redirect } from "next/navigation";
import { readAdmin } from "@/api/platform";
import { AdminLoginForm } from "@/team/admin-login-form";

export default async function LoginPage() {
  if (await readAdmin()) redirect("/");
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-4 p-4">
      <div className="flex items-center justify-between">
        <Logo />
        <LanguageSwitch />
      </div>
      <AdminLoginForm />
    </main>
  );
}

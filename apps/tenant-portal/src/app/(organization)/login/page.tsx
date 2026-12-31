import { redirect } from "next/navigation";
import { readGuest } from "@/api/server";
import { LoginForm } from "@/login/login-form";

export default async function LoginPage() {
  if (await readGuest()) redirect("/");
  return (
    <div className="mx-auto max-w-md">
      <LoginForm />
    </div>
  );
}

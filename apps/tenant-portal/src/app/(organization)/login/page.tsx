import { redirect } from "next/navigation";
import { readGuest } from "@/api/server";
import { LoginForm } from "@/login/login-form";
import { readNextPath } from "@/login/next-path";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const nextPath = readNextPath((await searchParams).next);
  if (await readGuest()) redirect(nextPath);
  return (
    <div className="mx-auto max-w-md">
      <LoginForm nextPath={nextPath} />
    </div>
  );
}

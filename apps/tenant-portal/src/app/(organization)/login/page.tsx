import { redirect } from "next/navigation";
import { readGuest } from "@/api/server";
import { CenteredArea } from "@/components/centered-area";
import { LoginForm } from "@/login/login-form";
import { readNextPath } from "@/login/next-path";

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const nextPath = readNextPath((await searchParams).next);
  if (await readGuest()) redirect(nextPath);
  return (
    <CenteredArea>
      <LoginForm nextPath={nextPath} />
    </CenteredArea>
  );
}

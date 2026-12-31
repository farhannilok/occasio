import { getMessages } from "@occasio/i18n";
import { redirect } from "next/navigation";
import { requireStaff } from "@/api/staff";
import { readLocale } from "@/locale/read-locale";
import { MemberForm } from "@/members/member-form";
import { MEMBERS_PATH } from "@/members/member-list-query";
import { BackLink } from "@/staff/back-link";

export default async function NewMemberPage() {
  const staff = await requireStaff();
  if (!staff.permissions.includes("staff.manage")) redirect("/admin");
  const texts = getMessages(await readLocale()).members;

  return (
    <div className="mx-auto grid w-full max-w-3xl grid-cols-1 gap-6">
      <BackLink href={MEMBERS_PATH}>{texts.title}</BackLink>
      <h1 className="text-2xl font-semibold">{texts.add}</h1>
      <MemberForm ownPermissions={staff.permissions} />
    </div>
  );
}

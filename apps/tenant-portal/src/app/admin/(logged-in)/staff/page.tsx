import { getMessages } from "@occasio/i18n";
import { Button } from "@occasio/ui";
import { UserPlus } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { readMembers, requireStaff } from "@/api/staff";
import { readLocale } from "@/locale/read-locale";
import { MEMBERS_PATH, memberListQuerySchema, sortMembers } from "@/members/member-list-query";
import { MemberTable } from "@/members/member-table";

export default async function MembersPage({ searchParams }: PageProps<"/admin/staff">) {
  const staff = await requireStaff();
  if (!staff.permissions.includes("staff.manage")) redirect("/admin");

  const query = memberListQuerySchema.parse(await searchParams);
  const members = sortMembers(await readMembers(), query);
  const locale = await readLocale();
  const texts = getMessages(locale).members;

  return (
    <div className="grid grid-cols-1 gap-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div className="grid gap-1">
          <h1 className="text-2xl font-semibold">{texts.title}</h1>
          <p className="text-muted-foreground">{texts.introduction}</p>
        </div>
        <Button asChild>
          <Link href={`${MEMBERS_PATH}/new`}>
            <UserPlus aria-hidden="true" />
            {texts.add}
          </Link>
        </Button>
      </header>
      <MemberTable members={members} query={query} ownId={staff.id} locale={locale} />
    </div>
  );
}

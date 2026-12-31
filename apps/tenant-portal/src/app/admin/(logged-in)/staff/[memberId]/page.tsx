import type { StaffMember } from "@occasio/contracts";
import { getMessages, toLocaleDigits } from "@occasio/i18n";
import { Card } from "@occasio/ui";
import { notFound, redirect } from "next/navigation";
import { readMember, requireStaff } from "@/api/staff";
import { readLocale } from "@/locale/read-locale";
import { AccessPanel } from "@/members/access-panel";
import { MemberBadge } from "@/members/member-badge";
import { MemberForm } from "@/members/member-form";
import { MEMBERS_PATH } from "@/members/member-list-query";
import { BackLink } from "@/staff/back-link";

export default async function MemberPage({ params }: PageProps<"/admin/staff/[memberId]">) {
  const { memberId } = await params;
  const staff = await requireStaff();
  if (!staff.permissions.includes("staff.manage")) redirect("/admin");
  const member = await readMember(memberId);
  if (!member) notFound();

  const locale = await readLocale();
  const messages = getMessages(locale);
  const texts = messages.members;
  const facts = [
    { label: texts.phone, value: toLocaleDigits(member.phone, locale) },
    { label: texts.email, value: member.email },
    { label: texts.role, value: messages.roles[member.role] },
  ];

  return (
    <div className="mx-auto grid w-full max-w-3xl grid-cols-1 gap-6">
      <BackLink href={MEMBERS_PATH}>{texts.title}</BackLink>
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold wrap-anywhere">{member.name}</h1>
        <MemberBadge member={member} locale={locale} />
      </div>
      {member.canBeManaged ? (
        <MemberForm member={member} ownPermissions={staff.permissions} />
      ) : (
        <Card className="grid grid-cols-1 gap-5">
          <dl className="grid gap-4 sm:grid-cols-2">
            {facts.map(({ label, value }) => (
              <div key={label}>
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="font-medium wrap-anywhere">{value}</dd>
              </div>
            ))}
          </dl>
          <p className="text-sm text-muted-foreground">
            {texts[explainProtection(member, staff.id)]}
          </p>
        </Card>
      )}
      {(member.canBeManaged || member.isLoginLocked) && <AccessPanel member={member} />}
    </div>
  );
}

function explainProtection(member: StaffMember, ownId: string) {
  if (member.role === "owner") return "ownerAccount";
  return member.id === ownId ? "ownAccount" : "strongerAccount";
}

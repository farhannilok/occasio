import { getMessages } from "@occasio/i18n";
import { notFound, redirect } from "next/navigation";
import { readStaffRegistration, requireStaff } from "@/api/staff";
import { readLocale } from "@/locale/read-locale";
import { BackLink } from "@/staff/back-link";
import { GuestHeader } from "@/staff/guest-header";
import { GUEST_LIST_PATH } from "@/staff/guest-list-path";
import { RegisteredPeople } from "@/staff/registered-people";
import { RegistrationSummary } from "@/staff/registration-summary";

export default async function StaffRegistrationPage({
  params,
}: PageProps<"/admin/guests/[registrationId]">) {
  const { registrationId } = await params;
  const staff = await requireStaff();
  if (!staff.permissions.includes("registrations.view")) redirect("/admin");
  const registration = await readStaffRegistration(registrationId);
  if (!registration) notFound();

  const locale = await readLocale();
  return (
    <div className="mx-auto grid w-full max-w-5xl grid-cols-1 gap-6">
      <BackLink href={GUEST_LIST_PATH}>{getMessages(locale).guestList.title}</BackLink>
      <GuestHeader
        registration={registration}
        canRemovePhoto={staff.permissions.includes("events.manage")}
        locale={locale}
      />
      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <RegisteredPeople tickets={registration.tickets} locale={locale} />
        <RegistrationSummary registration={registration} locale={locale} />
      </div>
    </div>
  );
}

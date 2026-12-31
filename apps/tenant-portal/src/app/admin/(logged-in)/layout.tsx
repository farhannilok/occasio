import { SidebarLayout } from "@occasio/web/server";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { readOrganization } from "@/api/server";
import { requireStaff } from "@/api/staff";
import { StaffSidebar } from "@/staff/staff-sidebar";

export default async function LoggedInLayout({ children }: { children: ReactNode }) {
  const staff = await requireStaff();
  const organization = await readOrganization();
  if (!organization) notFound();

  return (
    <SidebarLayout
      sidebar={<StaffSidebar organization={organization} staff={staff} />}
      hasModeToggle
    >
      {children}
    </SidebarLayout>
  );
}

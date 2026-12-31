import { SidebarLayout } from "@occasio/web/server";
import type { ReactNode } from "react";
import { requireAdmin } from "@/api/platform";
import { AdminSidebar } from "@/team/admin-sidebar";

export default async function LoggedInLayout({ children }: { children: ReactNode }) {
  const admin = await requireAdmin();
  return <SidebarLayout sidebar={<AdminSidebar admin={admin} />}>{children}</SidebarLayout>;
}

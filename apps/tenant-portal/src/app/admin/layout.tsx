import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { readOrganization } from "@/api/server";

// Search engines should not list the staff area.
export const metadata: Metadata = { title: "Admin", robots: { index: false } };

/** Gives the staff area its own colours, so nobody mistakes it for the guest pages. */
export default async function AdminLayout({ children }: { children: ReactNode }) {
  if (!(await readOrganization())) notFound();
  return (
    <div data-theme="staff" className="min-h-dvh bg-background text-foreground">
      {children}
    </div>
  );
}

import { redirect } from "next/navigation";
import { ORGANIZATIONS_PATH } from "@/organizations/organization-list-query";

export default function HomePage() {
  redirect(ORGANIZATIONS_PATH);
}

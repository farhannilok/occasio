import { DEFAULT_PERMISSIONS, staffRoleSchema } from "@occasio/contracts";
import type { Database } from "@/database/database.js";
import { organizations, staffMembers } from "@/database/schema.js";
import { hashPassword } from "@/login/password-hash.js";
import { readCookie, type startApi } from "./start-api.js";

const PASSWORD = "blue-mango-42";

/** Creates an organization with one person in each role: owner@<slug>.test and so on. */
export async function createOrganization(database: Database, slug: string): Promise<string> {
  const passwordHash = await hashPassword(PASSWORD);
  return database.forPlatform(async (transaction) => {
    const [organization] = await transaction
      .insert(organizations)
      .values({ slug, nameBn: slug, nameEn: slug, shortNameBn: slug, shortNameEn: slug })
      .returning();
    if (!organization) throw new Error("The organization was not saved");

    const staff = staffRoleSchema.options.map((role, index) => ({
      organizationId: organization.id,
      name: role,
      phone: `+880171100000${index}`,
      email: `${role}@${slug}.test`,
      passwordHash,
      role,
      permissions: DEFAULT_PERMISSIONS[role],
    }));
    await transaction.insert(staffMembers).values(staff);
    return organization.id;
  });
}

/** Logs a staff member in and returns their cookie. */
export async function logInAs(
  api: Awaited<ReturnType<typeof startApi>>,
  role: string,
  site: string,
): Promise<string> {
  const body = { identifier: `${role}@${site}.test`, password: PASSWORD };
  return readCookie(await api.send("POST", "/staff/login", { site, body }));
}

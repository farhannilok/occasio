import { DEFAULT_PERMISSIONS, newPasswordSchema } from "@occasio/contracts";
import { eq } from "drizzle-orm";
import { readEnv } from "@/config/env.js";
import { Database } from "@/database/database.js";
import { organizations, staffMembers } from "@/database/schema.js";
import { hashPassword } from "@/login/password-hash.js";

/** Sample organizations for local development. Running it again changes nothing. */
const SAMPLE_ORGANIZATIONS = [
  {
    organization: { slug: "adsn", nameBn: "এডিএসএন", nameEn: "ADSN" },
    staff: [
      { role: "owner", name: "ADSN Owner", phone: "+8801700000001", email: "owner@adsn.test" },
      { role: "gate", name: "ADSN Gate", phone: "+8801700000002", email: "gate@adsn.test" },
    ],
  },
  {
    organization: { slug: "green-school", nameBn: "সবুজ স্কুল", nameEn: "Green School" },
    staff: [
      { role: "owner", name: "Green Owner", phone: "+8801700000003", email: "owner@green.test" },
    ],
  },
] as const;

const env = readEnv(process.env);
// These accounts share one password that is written in a public example file.
if (env.APP_ENV !== "development") throw new Error("Sample data is for local development only.");

const passwordHash = await hashPassword(newPasswordSchema.parse(process.env.SEED_PASSWORD));
const database = new Database(env);

await database.forPlatform(async (transaction) => {
  for (const sample of SAMPLE_ORGANIZATIONS) {
    const { organization, staff } = sample;
    await transaction.insert(organizations).values(organization).onConflictDoNothing();
    const [saved] = await transaction
      .select({ id: organizations.id })
      .from(organizations)
      .where(eq(organizations.slug, organization.slug));
    if (!saved) throw new Error(`Could not save ${organization.slug}`);

    const rows = staff.map((person) => ({
      ...person,
      organizationId: saved.id,
      permissions: DEFAULT_PERMISSIONS[person.role],
      passwordHash,
    }));
    await transaction.insert(staffMembers).values(rows).onConflictDoNothing();
  }
});
await database.onApplicationShutdown();
process.stdout.write("Sample organizations are ready: adsn, green-school.\n");

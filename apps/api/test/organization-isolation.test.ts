import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { Database } from "@/database/database.js";
import { organizations, staffMembers } from "@/database/schema.js";
import { TEST_ENV } from "./test-services.js";

const database = new Database(TEST_ENV);

function newStaffMember(organizationId: string) {
  return {
    organizationId,
    name: "Test Person",
    phone: "+8801711223344",
    email: "person@example.com",
    passwordHash: "not-a-real-hash",
    role: "admin" as const,
    permissions: [],
  };
}

/** Drizzle wraps database errors, so the reason is in the cause. */
function refusedBecause(reason: string) {
  return expect.objectContaining({
    cause: expect.objectContaining({ message: expect.stringContaining(reason) }),
  });
}

describe("one organization can never reach another", () => {
  let adsnId: string;
  let rivalId: string;

  beforeAll(async () => {
    const created = await database.forPlatform(async (transaction) => {
      const rows = await transaction
        .insert(organizations)
        .values([
          {
            slug: "adsn",
            nameBn: "এডিএসএন",
            nameEn: "ADSN",
            shortNameBn: "এডিএসএন",
            shortNameEn: "ADSN",
          },
          {
            slug: "rival",
            nameBn: "অন্য স্কুল",
            nameEn: "Rival School",
            shortNameBn: "অন্য স্কুল",
            shortNameEn: "Rival School",
          },
        ])
        .returning();
      await transaction.insert(staffMembers).values(rows.map((row) => newStaffMember(row.id)));
      return rows;
    });
    adsnId = created[0]?.id ?? "";
    rivalId = created[1]?.id ?? "";
  });
  afterAll(() => database.onApplicationShutdown());

  it("sees only itself, even when a query forgets to filter", async () => {
    const seen = await database.forOrganization(adsnId, async (transaction) => ({
      organizations: await transaction.select().from(organizations),
      staff: await transaction.select().from(staffMembers),
    }));
    expect(seen.organizations.map((row) => row.slug)).toEqual(["adsn"]);
    expect(seen.staff.map((row) => row.organizationId)).toEqual([adsnId]);
  });

  it("finds nothing when it asks for the other one directly", async () => {
    const found = await database.forOrganization(adsnId, (transaction) =>
      transaction.select().from(staffMembers).where(eq(staffMembers.organizationId, rivalId)),
    );
    expect(found).toEqual([]);
  });

  it("changes nothing that belongs to the other one", async () => {
    const changed = await database.forOrganization(adsnId, (transaction) =>
      transaction
        .update(staffMembers)
        .set({ name: "Hacked" })
        .where(eq(staffMembers.organizationId, rivalId))
        .returning(),
    );
    expect(changed).toEqual([]);
  });

  it("cannot add staff to the other one, or move its own staff there", async () => {
    const adding = database.forOrganization(adsnId, (transaction) =>
      transaction.insert(staffMembers).values(newStaffMember(rivalId)),
    );
    await expect(adding).rejects.toEqual(refusedBecause("row-level security"));

    const moving = database.forOrganization(adsnId, (transaction) =>
      transaction.update(staffMembers).set({ organizationId: rivalId }),
    );
    await expect(moving).rejects.toEqual(refusedBecause("row-level security"));
  });

  it.each([{ status: "active" as const }, { slug: "stolen" }])(
    "cannot change its own %o",
    async (change) => {
      const changing = database.forOrganization(adsnId, (transaction) =>
        transaction.update(organizations).set(change),
      );
      await expect(changing).rejects.toEqual(refusedBecause("permission denied"));
    },
  );

  it("leaves no access behind for the next user of a connection", async () => {
    await database.forOrganization(adsnId, (transaction) =>
      transaction.select().from(organizations),
    );
    // Goes around Database on purpose, reusing the connection it just gave back.
    // biome-ignore lint/complexity/useLiteralKeys: brackets are how a test reaches a private field
    const next = await database["appPool"].query("SELECT id FROM organizations");
    expect(next.rows).toEqual([]);
  });

  it("keeps password hashes away from the master admin", async () => {
    const reading = database.forPlatform((transaction) =>
      transaction.select({ passwordHash: staffMembers.passwordHash }).from(staffMembers),
    );
    await expect(reading).rejects.toEqual(refusedBecause("permission denied"));
  });

  it("protects every table, including ones added later", async () => {
    const unprotected = await database.forPlatform((transaction) =>
      transaction.execute(sql`
        select relname from pg_class
        where relnamespace = 'public'::regnamespace and relkind = 'r' and not relrowsecurity
      `),
    );
    expect(unprotected.rows).toEqual([]);
  });
});

import { DEFAULT_PERMISSIONS, newPasswordSchema } from "@occasio/contracts";
import { and, eq } from "drizzle-orm";
import type { Actor } from "@/activity/activity-log.js";
import { readEnv } from "@/config/env.js";
import { Database } from "@/database/database.js";
import { organizations, platformAdmins, staffMembers } from "@/database/schema.js";
import { EventService } from "@/event/event.service.js";
import { EventImageService } from "@/event/event-image.service.js";
import { ImageStorage } from "@/image/image-storage.js";
import { hashPassword } from "@/login/password-hash.js";
import { addSampleRegistrations } from "@/sample-data/add-sample-registrations.js";
import { drawBanner } from "@/sample-data/draw-banner.js";
import { SAMPLE_EVENTS } from "@/sample-data/sample-events.js";
import { SAMPLE_ORGANIZATIONS } from "@/sample-data/sample-organizations.js";

/** For the master admin at admin.localhost. */
const SAMPLE_PLATFORM_ADMIN = { name: "Occasio Admin", email: "admin@occasio.test" };

const env = readEnv(process.env);
// These accounts share one password, and their phone numbers are public.
if (env.APP_ENV === "production") throw new Error("Sample data must never reach real people.");

const passwordHash = await hashPassword(newPasswordSchema.parse(process.env.SEED_PASSWORD));
const database = new Database(env);
// The same services as the staff screens use, so the same rules apply.
const eventService = new EventService(database);
const imageService = new EventImageService(database, new ImageStorage(env));

try {
  // On a server, the team adds itself with its own passwords: pnpm platform:admin.
  if (env.APP_ENV === "development") await addPlatformAdmin();
  for (const sample of SAMPLE_ORGANIZATIONS) {
    await addEvents(await addOrganization(sample), sample.organization.slug);
  }
  process.stdout.write("Sample organizations are ready: adsn, green-school.\n");
} finally {
  await database.onApplicationShutdown();
}

async function addPlatformAdmin(): Promise<void> {
  await database.forPlatform((transaction) =>
    transaction
      .insert(platformAdmins)
      .values({ ...SAMPLE_PLATFORM_ADMIN, passwordHash, mustChangePassword: false })
      .onConflictDoNothing(),
  );
}

/** Running it again changes nothing. Returns the owner, who then creates the events. */
function addOrganization({
  organization,
  staff,
}: (typeof SAMPLE_ORGANIZATIONS)[number]): Promise<Actor> {
  return database.forPlatform(async (transaction) => {
    await transaction.insert(organizations).values(organization).onConflictDoNothing();
    const [saved] = await transaction
      .select({ id: organizations.id })
      .from(organizations)
      .where(eq(organizations.slug, organization.slug));
    if (!saved) throw new Error(`Could not save ${organization.slug}`);
    const organizationId = saved.id;

    const rows = staff.map((person) => ({
      ...person,
      organizationId,
      permissions: DEFAULT_PERMISSIONS[person.role],
      passwordHash,
    }));
    await transaction.insert(staffMembers).values(rows).onConflictDoNothing();
    const [owner] = await transaction
      .select({ staffId: staffMembers.id })
      .from(staffMembers)
      .where(and(eq(staffMembers.organizationId, organizationId), eq(staffMembers.role, "owner")));
    if (!owner) throw new Error(`${organization.slug} has no owner`);
    return { organizationId, staffId: owner.staffId };
  });
}

/** Only for an organization without events, so nobody's own work is mixed with samples. */
async function addEvents(owner: Actor, slug: keyof typeof SAMPLE_EVENTS): Promise<void> {
  const existingEvents = await eventService.listAll(owner.organizationId);
  if (existingEvents.length > 0) return;

  for (const [index, sample] of SAMPLE_EVENTS[slug].entries()) {
    const { event, ticketTypes, registrationCount, banner } = sample;
    const { id } = await eventService.create(owner, event);
    await imageService.set(owner, id, "banner", await drawBanner(banner));
    for (const ticketType of ticketTypes) await eventService.addTicketType(owner, id, ticketType);
    if (!registrationCount) continue;

    await eventService.setStatus(owner, id, { status: "published" });
    const saved = await eventService.findById(owner.organizationId, id);
    await addSampleRegistrations(database, owner, saved, registrationCount, index * 1000);
  }
}

import { DEFAULT_PERMISSIONS, newPasswordSchema } from "@occasio/contracts";
import { eq, inArray } from "drizzle-orm";
import { readEnv } from "@/config/env.js";
import { Database } from "@/database/database.js";
import { organizations, platformAdmins, staffMembers } from "@/database/schema.js";
import { EventService } from "@/event/event.service.js";
import { hashPassword } from "@/login/password-hash.js";

/** Sample organizations for local development. Running it again changes nothing. */
const SAMPLE_ORGANIZATIONS = [
  {
    organization: {
      slug: "adsn",
      nameBn: "এডিএসএন",
      nameEn: "ADSN",
      shortNameBn: "এডিএসএন",
      shortNameEn: "ADSN",
    },
    staff: [
      { role: "owner", name: "ADSN Owner", phone: "+8801700000001", email: "owner@adsn.test" },
      { role: "gate", name: "ADSN Gate", phone: "+8801700000002", email: "gate@adsn.test" },
      {
        role: "moderator",
        name: "ADSN Moderator",
        phone: "+8801700000004",
        email: "moderator@adsn.test",
      },
    ],
  },
  {
    organization: {
      slug: "green-school",
      nameBn: "সবুজ স্কুল",
      nameEn: "Green School",
      shortNameBn: "সবুজ স্কুল",
      shortNameEn: "Green School",
    },
    staff: [
      { role: "owner", name: "Green Owner", phone: "+8801700000003", email: "owner@green.test" },
    ],
  },
] as const;

const SAMPLE_OWNER_PHONES = SAMPLE_ORGANIZATIONS.map(({ staff }) => staff[0].phone);

/** For the master admin at admin.localhost. */
const SAMPLE_PLATFORM_ADMIN = { name: "Occasio Admin", email: "admin@occasio.test" };

const daysFromNow = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString();

const SAMPLE_EVENT = {
  slug: "reunion",
  titleBn: "পুনর্মিলনী উৎসব",
  titleEn: "Grand Reunion",
  taglineBn: "পুরোনো বন্ধুদের সঙ্গে আবার এক দিন",
  taglineEn: "One more day with old friends",
  descriptionBn: "সকালের নাশতা দিয়ে শুরু, সন্ধ্যায় সাংস্কৃতিক অনুষ্ঠান।\n\nপরিবারের সদস্যদের নিয়ে আসতে পারবেন।",
  descriptionEn:
    "We start with breakfast and end with a cultural evening.\n\nYou are welcome to bring your family.",
  venueBn: "স্কুল মাঠ, ঢাকা",
  venueEn: "School field, Dhaka",
  startsAt: daysFromNow(30),
  endsAt: daysFromNow(30.4),
  registrationClosesAt: daysFromNow(20),
};

const SAMPLE_TICKET_TYPES = [
  {
    nameBn: "সাধারণ",
    nameEn: "General",
    descriptionBn: "প্রবেশ ও দুপুরের খাবার",
    descriptionEn: "Entry and lunch",
    pricePaisa: 50_000,
    capacity: 300,
    goodies: [],
    isActive: true,
  },
  {
    nameBn: "বিশেষ",
    nameEn: "Premium",
    descriptionBn: "প্রবেশ, দুপুরের খাবার ও সামনের সারির আসন",
    descriptionEn: "Entry, lunch and a seat in front",
    pricePaisa: 150_000,
    capacity: 100,
    goodies: [
      { nameBn: "টি-শার্ট", nameEn: "T-shirt", needsSize: true },
      { nameBn: "মগ", nameEn: "Mug", needsSize: false },
    ],
    isActive: true,
  },
];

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
  await transaction
    .insert(platformAdmins)
    .values({ ...SAMPLE_PLATFORM_ADMIN, passwordHash, mustChangePassword: false })
    .onConflictDoNothing();
});

// Goes through the same service as the staff screens, so the same rules apply.
const eventService = new EventService(database);
const owners = await database.forPlatform((transaction) =>
  transaction
    .select({ organizationId: staffMembers.organizationId, staffId: staffMembers.id })
    .from(staffMembers)
    .where(inArray(staffMembers.phone, SAMPLE_OWNER_PHONES)),
);
for (const owner of owners) {
  const existingEvents = await eventService.listAll(owner.organizationId);
  if (existingEvents.length > 0) continue;
  const event = await eventService.create(owner, SAMPLE_EVENT);
  for (const ticketType of SAMPLE_TICKET_TYPES) {
    await eventService.addTicketType(owner, event.id, ticketType);
  }
  await eventService.setStatus(owner, event.id, { status: "published" });
}
await database.onApplicationShutdown();
process.stdout.write("Sample organizations are ready: adsn, green-school.\n");

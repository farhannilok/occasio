import type { CreateEvent, TicketTypeDetails } from "@occasio/contracts";
import type { BannerColours } from "./draw-banner.js";
import type { SampleSlug } from "./sample-organizations.js";

interface SampleEvent {
  event: CreateEvent;
  ticketTypes: TicketTypeDetails[];
  /** Left out for a draft, which nobody can register for. */
  registrationCount?: number;
  banner: BannerColours;
}

/** That many days from today, at a full hour in Bangladesh, which is 6 hours ahead of UTC. */
function onDay(days: number, hour: number): string {
  const date = new Date(Date.now() + 6 * 3_600_000);
  date.setUTCDate(date.getUTCDate() + days);
  date.setUTCHours(hour - 6, 0, 0, 0);
  return date.toISOString();
}

const TICKET = { goodies: [], isActive: true };
const SHIRT = { nameBn: "টি-শার্ট", nameEn: "T-shirt", needsSize: true };
const MUG = { nameBn: "মগ", nameEn: "Mug", needsSize: false };

/** One of each kind that staff meet: open for registration, over, and still being prepared. */
export const SAMPLE_EVENTS: Record<SampleSlug, SampleEvent[]> = {
  adsn: [
    {
      event: {
        slug: "reunion",
        titleBn: "পুনর্মিলনী উৎসব",
        titleEn: "Grand Reunion",
        taglineBn: "পুরোনো বন্ধুদের সঙ্গে আবার এক দিন",
        taglineEn: "One more day with old friends",
        descriptionBn:
          "সকালের নাশতা দিয়ে শুরু, সন্ধ্যায় সাংস্কৃতিক অনুষ্ঠান।\n\nপরিবারের সদস্যদের নিয়ে আসতে পারবেন।",
        descriptionEn:
          "We start with breakfast and end with a cultural evening.\n\nYou are welcome to bring your family.",
        venueBn: "স্কুল মাঠ, ঢাকা",
        venueEn: "School field, Dhaka",
        startsAt: onDay(30, 9),
        endsAt: onDay(30, 20),
        registrationClosesAt: onDay(20, 22),
      },
      ticketTypes: [
        {
          ...TICKET,
          nameBn: "সাধারণ",
          nameEn: "General",
          descriptionBn: "প্রবেশ ও দুপুরের খাবার",
          descriptionEn: "Entry and lunch",
          pricePaisa: 50_000,
          capacity: 300,
        },
        {
          ...TICKET,
          nameBn: "বিশেষ",
          nameEn: "Premium",
          descriptionBn: "প্রবেশ, দুপুরের খাবার ও সামনের সারির আসন",
          descriptionEn: "Entry, lunch and a seat in front",
          pricePaisa: 150_000,
          capacity: 150,
          goodies: [SHIRT, MUG],
        },
      ],
      registrationCount: 150,
      banner: { from: [8, 58, 46], to: [20, 110, 82], lights: [246, 171, 28] },
    },
    {
      event: {
        slug: "science-fair",
        titleBn: "বিজ্ঞান মেলা",
        titleEn: "Science Fair",
        taglineBn: "শিক্ষার্থীদের তৈরি ৪০টি প্রকল্প",
        taglineEn: "Forty projects made by students",
        descriptionBn: "দিনব্যাপী প্রদর্শনী, কুইজ ও পুরস্কার বিতরণী।",
        descriptionEn: "A full day of projects, a quiz and prizes.",
        venueBn: "মিলনায়তন, ঢাকা",
        venueEn: "Auditorium, Dhaka",
        startsAt: onDay(-12, 10),
        endsAt: onDay(-12, 17),
        registrationClosesAt: onDay(-14, 22),
      },
      ticketTypes: [
        {
          ...TICKET,
          nameBn: "দর্শনার্থী",
          nameEn: "Visitor",
          descriptionBn: "প্রবেশ ও একটি মগ",
          descriptionEn: "Entry and a mug",
          pricePaisa: 20_000,
          capacity: 200,
          goodies: [MUG],
        },
      ],
      registrationCount: 70,
      banner: { from: [18, 32, 74], to: [40, 92, 150], lights: [150, 220, 255] },
    },
    {
      event: {
        slug: "cultural-night",
        titleBn: "সাংস্কৃতিক সন্ধ্যা",
        titleEn: "Cultural Night",
        taglineBn: "গান, নাচ ও আবৃত্তি",
        taglineEn: "Songs, dance and poetry",
        descriptionBn: "বিস্তারিত শীঘ্রই জানানো হবে।",
        descriptionEn: "Details will follow soon.",
        venueBn: "মিলনায়তন, ঢাকা",
        venueEn: "Auditorium, Dhaka",
        startsAt: onDay(75, 17),
        endsAt: onDay(75, 21),
        registrationClosesAt: onDay(70, 22),
      },
      ticketTypes: [],
      banner: { from: [70, 16, 44], to: [150, 48, 74], lights: [255, 196, 120] },
    },
  ],
  "green-school": [
    {
      event: {
        slug: "sports-day",
        titleBn: "বার্ষিক ক্রীড়া প্রতিযোগিতা",
        titleEn: "Annual Sports Day",
        taglineBn: "দৌড়, দড়ি টানাটানি ও আরও অনেক কিছু",
        taglineEn: "Races, tug of war and much more",
        descriptionBn: "শিক্ষার্থী, অভিভাবক ও প্রাক্তন শিক্ষার্থী সবাই আমন্ত্রিত।",
        descriptionEn: "Students, parents and former students are all invited.",
        venueBn: "স্কুল মাঠ, গাজীপুর",
        venueEn: "School field, Gazipur",
        startsAt: onDay(9, 8),
        endsAt: onDay(9, 16),
        registrationClosesAt: onDay(3, 22),
      },
      ticketTypes: [
        {
          ...TICKET,
          nameBn: "দর্শক",
          nameEn: "Spectator",
          descriptionBn: "প্রবেশ ও নাশতা",
          descriptionEn: "Entry and a snack",
          pricePaisa: 10_000,
          capacity: 250,
        },
        {
          ...TICKET,
          nameBn: "প্রতিযোগী",
          nameEn: "Competitor",
          descriptionBn: "অংশগ্রহণ, নাশতা ও টি-শার্ট",
          descriptionEn: "Taking part, a snack and a T-shirt",
          pricePaisa: 40_000,
          capacity: 80,
          goodies: [SHIRT],
        },
      ],
      registrationCount: 60,
      banner: { from: [120, 60, 10], to: [214, 130, 30], lights: [255, 240, 190] },
    },
  ],
};

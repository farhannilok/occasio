/** Everyone here is invented, and so are their numbers and addresses. */
export const SAMPLE_ORGANIZATIONS = [
  {
    organization: {
      slug: "adsn",
      nameBn: "এডিএসএন",
      nameEn: "ADSN",
      shortNameBn: "এডিএসএন",
      shortNameEn: "ADSN",
    },
    staff: [
      { role: "owner", name: "Kamal Hossain", phone: "+8801700000001", email: "owner@adsn.test" },
      { role: "gate", name: "Shila Akter", phone: "+8801700000002", email: "gate@adsn.test" },
      {
        role: "moderator",
        name: "Tanvir Rahman",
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
      { role: "owner", name: "Farida Begum", phone: "+8801700000003", email: "owner@green.test" },
    ],
  },
] as const;

export type SampleSlug = (typeof SAMPLE_ORGANIZATIONS)[number]["organization"]["slug"];

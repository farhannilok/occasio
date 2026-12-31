import { z } from "zod";
import { emailSchema } from "./contact.js";

const nameSchema = z.string().trim().min(2).max(80);
const shortTextSchema = z.string().trim().min(1).max(120);

/** What guests write about themselves. Null means they left it empty. */
export const guestDetailsSchema = z.object({
  name: nameSchema.nullable(),
  nickname: shortTextSchema.nullable(),
  /** Only for contact. It cannot be used to log in, because nobody proved it is theirs. */
  contactEmail: emailSchema.nullable(),
  /** Such as "Teacher". */
  designation: shortTextSchema.nullable(),
  /** The organization where they work. */
  workplace: shortTextSchema.nullable(),
  /** Where they graduated. */
  institute: shortTextSchema.nullable(),
});
export type GuestDetails = z.infer<typeof guestDetailsSchema>;

/** A logged-in guest, as their own screens see them. */
export const guestProfileSchema = guestDetailsSchema.extend({
  id: z.uuid(),
  phone: z.string(),
  /** Can be used to log in. */
  email: z.string().nullable(),
  /** Changes with every new photo. Only the guest and permitted staff can open it. */
  photoImageId: z.uuid().nullable(),
});
export type GuestProfile = z.infer<typeof guestProfileSchema>;

/** Whether an event asks for something. */
export const requestLevelSchema = z.enum(["hidden", "optional", "required"]);
export type RequestLevel = z.infer<typeof requestLevelSchema>;

/** What an event asks from the guest who registers. Name and phone are always known. */
export const requestedDetailsSchema = z.object({
  photo: requestLevelSchema,
  nickname: requestLevelSchema,
  email: requestLevelSchema,
  profession: requestLevelSchema,
  institute: requestLevelSchema,
});
export type RequestedDetails = z.infer<typeof requestedDetailsSchema>;
export type RequestedDetail = keyof RequestedDetails;

/** The field of the profile that must be filled in for each requested detail. */
export const PROFILE_FIELDS = {
  photo: "photoImageId",
  nickname: "nickname",
  email: "contactEmail",
  // The workplace stays optional: students and retired people have none.
  profession: "designation",
  institute: "institute",
} as const satisfies Record<RequestedDetail, keyof GuestProfile>;

type AnsweredFields = Pick<GuestProfile, (typeof PROFILE_FIELDS)[RequestedDetail]>;

/** The required details that this guest has not given yet. */
export function findMissingDetails(
  requested: RequestedDetails,
  guest: AnsweredFields,
): RequestedDetail[] {
  return requestedDetailsSchema
    .keyof()
    .options.filter((detail) => requested[detail] === "required" && !guest[PROFILE_FIELDS[detail]]);
}

"use client";

import {
  type GuestDetails,
  type GuestProfile,
  guestDetailsSchema,
  type RequestedDetails,
  type RequestLevel,
} from "@occasio/contracts";
import { TextField } from "@occasio/ui";
import { ImageUpload } from "@/form/image-upload";
import { useLocale } from "@/locale/locale-provider";
import { GuestPhoto } from "./guest-photo";

export type WrittenDetail = Exclude<keyof GuestDetails, "name">;

const WRITTEN_DETAILS: WrittenDetail[] = [
  "nickname",
  "contactEmail",
  "designation",
  "workplace",
  "institute",
];

/** Reads what was typed. Leaves out fields that were not shown, so they stay unchanged. */
export function readWrittenDetails(form: FormData) {
  const shown = WRITTEN_DETAILS.filter((name) => form.has(name));
  return guestDetailsSchema
    .partial()
    .safeParse(Object.fromEntries(shown.map((name) => [name, form.get(name) || null])));
}

interface GuestDetailFieldsProps {
  guest: GuestProfile;
  requested: RequestedDetails;
  invalidFields: string[];
  isPhotoMissing?: boolean;
}

/** The questions about the guest that the event asks, filled in with earlier answers. */
export function GuestDetailFields({
  guest,
  requested,
  invalidFields,
  isPhotoMissing = false,
}: GuestDetailFieldsProps) {
  const { messages } = useLocale();
  const texts = messages.profile;

  const describe = (name: WrittenDetail, level: RequestLevel) => ({
    name,
    label: texts[name],
    required: level === "required",
    defaultValue: guest[name] ?? "",
    error: invalidFields.includes(name) ? texts.fieldInvalid : undefined,
  });

  return (
    <>
      {requested.photo !== "hidden" && (
        <div className="grid gap-2">
          <p className="font-medium">
            {texts.photo}
            {requested.photo === "required" && (
              <span aria-hidden="true" className="text-destructive">
                {" *"}
              </span>
            )}
          </p>
          <ImageUpload
            path="/guest/me/photo"
            label={texts.photo}
            hint={texts.photoHint}
            preview={
              guest.photoImageId ? (
                <GuestPhoto photoImageId={guest.photoImageId} className="w-24 rounded-xl border" />
              ) : undefined
            }
          />
          {isPhotoMissing && (
            <p role="alert" className="text-sm text-destructive">
              {texts.photoMissing}
            </p>
          )}
        </div>
      )}
      {requested.nickname !== "hidden" && (
        <TextField {...describe("nickname", requested.nickname)} autoComplete="nickname" />
      )}
      {requested.email !== "hidden" && (
        <TextField
          {...describe("contactEmail", requested.email)}
          type="email"
          autoComplete="email"
          hint={texts.contactEmailHint}
        />
      )}
      {requested.profession !== "hidden" && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <TextField
            {...describe("designation", requested.profession)}
            hint={texts.designationHint}
            autoComplete="organization-title"
          />
          {/* Students and retired people have none, so this one is never required. */}
          <TextField {...describe("workplace", "optional")} autoComplete="organization" />
        </div>
      )}
      {requested.institute !== "hidden" && (
        <TextField {...describe("institute", requested.institute)} />
      )}
    </>
  );
}

import type { GuestProfile } from "@occasio/contracts";
import { classNames } from "@occasio/ui";

interface GuestPhotoProps {
  photoImageId: NonNullable<GuestProfile["photoImageId"]>;
  className?: string;
}

/** The logged-in guest's own photo, in the shape of a passport photo. */
export function GuestPhoto({ photoImageId, className }: GuestPhotoProps) {
  return (
    <img
      // The API ignores the id. It only makes browsers notice that the photo changed.
      src={`/api/guest/me/photo?version=${photoImageId}`}
      alt=""
      className={classNames("aspect-3/4 shrink-0 object-cover object-top", className)}
    />
  );
}

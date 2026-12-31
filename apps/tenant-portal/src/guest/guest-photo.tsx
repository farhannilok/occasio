import type { GuestProfile } from "@occasio/contracts";
import { classNames } from "@occasio/ui";

interface GuestPhotoProps {
  photoImageId: NonNullable<GuestProfile["photoImageId"]>;
  /** Where the API gives the photo. Staff open it through a registration. */
  path?: string;
  className?: string;
  onError?: () => void;
}

/** By default the logged-in guest's own photo, in the shape of a passport photo. */
export function GuestPhoto({
  photoImageId,
  path = "/guest/me/photo",
  className,
  onError,
}: GuestPhotoProps) {
  return (
    <img
      // The API ignores the id. It only makes browsers notice that the photo changed.
      src={`/api${path}?version=${photoImageId}`}
      alt=""
      onError={onError}
      className={classNames("aspect-3/4 shrink-0 object-cover object-top", className)}
    />
  );
}

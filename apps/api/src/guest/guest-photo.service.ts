import { randomUUID } from "node:crypto";
import { Inject, Injectable, Logger } from "@nestjs/common";
import type { GuestProfile } from "@occasio/contracts";
import { eq } from "drizzle-orm";
import { Database } from "@/database/database.js";
import { guests } from "@/database/schema.js";
import { ApiException } from "@/errors/api-exception.js";
import { ImageStorage } from "@/image/image-storage.js";
import { prepareImage } from "@/image/prepare-image.js";
import type { GuestActor } from "@/registration/registration.service.js";

const PHOTO_MAX_SIDE_PIXELS = 800;

/** Photos of people are always stored as private, unlike logos. */
@Injectable()
export class GuestPhotoService {
  private readonly logger = new Logger(GuestPhotoService.name);

  constructor(
    @Inject(Database) private readonly database: Database,
    @Inject(ImageStorage) private readonly imageStorage: ImageStorage,
  ) {}

  async read(
    organizationId: string,
    { photoImageId }: Pick<GuestProfile, "photoImageId">,
  ): Promise<Uint8Array> {
    const photo =
      photoImageId && (await this.imageStorage.read(organizationId, "private", photoImageId));
    if (!photo) throw new ApiException("NOT_FOUND");
    return photo;
  }

  async set(actor: GuestActor, file: Buffer): Promise<void> {
    const photo = await prepareImage(file, PHOTO_MAX_SIDE_PIXELS);
    const imageId = randomUUID();
    // Stored first, so the profile never points at a picture that is not there.
    await this.imageStorage.save(actor.organizationId, "private", imageId, photo);
    await this.replace(actor, imageId);
  }

  async remove(actor: GuestActor): Promise<void> {
    await this.replace(actor, null);
  }

  private async replace(
    { organizationId, guestId }: GuestActor,
    photoImageId: string | null,
  ): Promise<void> {
    const previousId = await this.database.forOrganization(organizationId, async (transaction) => {
      const [previous] = await transaction
        .select({ photoImageId: guests.photoImageId })
        .from(guests)
        .where(eq(guests.id, guestId))
        .for("update");
      await transaction.update(guests).set({ photoImageId }).where(eq(guests.id, guestId));
      return previous?.photoImageId;
    });

    if (!previousId) return;
    try {
      await this.imageStorage.delete(organizationId, "private", previousId);
    } catch (error) {
      // An old photo of a person should not stay around, so this deserves attention.
      this.logger.error(`Could not delete the old photo ${previousId}: ${error}`);
    }
  }
}

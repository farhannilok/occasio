import { randomUUID } from "node:crypto";
import { Inject, Injectable, Logger } from "@nestjs/common";
import type { GuestProfile } from "@occasio/contracts";
import { and, eq, gt } from "drizzle-orm";
import { type Actor, recordActivity } from "@/activity/activity-log.js";
import { Database, type Transaction } from "@/database/database.js";
import { events, guests, registrations, tickets } from "@/database/schema.js";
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

  async set({ organizationId, guestId }: GuestActor, file: Buffer): Promise<void> {
    const photo = await prepareImage(file, PHOTO_MAX_SIDE_PIXELS);
    const imageId = randomUUID();
    // Stored first, so the profile never points at a picture that is not there.
    await this.imageStorage.save(organizationId, "private", imageId, photo);
    try {
      await this.replace(organizationId, guestId, imageId);
    } catch (error) {
      await this.deleteFile(organizationId, imageId);
      throw error;
    }
  }

  async remove({ organizationId, guestId }: GuestActor): Promise<void> {
    await this.replace(organizationId, guestId, null);
  }

  /** Lets a guest choose another photo, although theirs is already on a ticket. */
  async removeByStaff(actor: Actor, registrationId: string): Promise<void> {
    const { organizationId } = actor;
    const previousId = await this.database.forOrganization(organizationId, async (transaction) => {
      const [guest] = await transaction
        .select({ id: guests.id, photoImageId: guests.photoImageId })
        .from(registrations)
        .innerJoin(guests, eq(guests.id, registrations.guestId))
        .where(eq(registrations.id, registrationId))
        .for("update", { of: guests });
      if (!guest) throw new ApiException("NOT_FOUND");
      if (!guest.photoImageId) return null;
      await transaction.update(guests).set({ photoImageId: null }).where(eq(guests.id, guest.id));
      await recordActivity(transaction, actor, "guest.photo_removed", guest.id);
      return guest.photoImageId;
    });
    if (previousId) await this.deleteFile(organizationId, previousId);
  }

  private async replace(
    organizationId: string,
    guestId: string,
    photoImageId: string | null,
  ): Promise<void> {
    const previousId = await this.database.forOrganization(organizationId, async (transaction) => {
      const [previous] = await transaction
        .select({ photoImageId: guests.photoImageId })
        .from(guests)
        .where(eq(guests.id, guestId))
        .for("update");
      // Otherwise a guest could sell their ticket and put the buyer's face on it.
      if (previous?.photoImageId && (await isOnValidTicket(transaction, guestId))) {
        throw new ApiException("PHOTO_LOCKED");
      }
      await transaction.update(guests).set({ photoImageId }).where(eq(guests.id, guestId));
      return previous?.photoImageId;
    });
    if (previousId) await this.deleteFile(organizationId, previousId);
  }

  /** What was asked for is already done, so a failure here is only written down for us. */
  private async deleteFile(organizationId: string, imageId: string): Promise<void> {
    try {
      await this.imageStorage.delete(organizationId, "private", imageId);
    } catch (error) {
      // A photo of a person should not stay around, so this deserves attention.
      this.logger.error(`Could not delete the photo ${imageId}: ${error}`);
    }
  }
}

/** True until the last event that the guest has paid for is over. */
async function isOnValidTicket(transaction: Transaction, guestId: string): Promise<boolean> {
  const [found] = await transaction
    .select({ id: tickets.id })
    .from(tickets)
    .innerJoin(registrations, eq(registrations.id, tickets.registrationId))
    .innerJoin(events, eq(events.id, registrations.eventId))
    .where(
      and(
        eq(registrations.guestId, guestId),
        eq(registrations.status, "confirmed"),
        eq(tickets.isForGuest, true),
        gt(events.endsAt, new Date()),
      ),
    )
    .limit(1);
  return found !== undefined;
}

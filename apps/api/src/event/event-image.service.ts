import { randomUUID } from "node:crypto";
import { Inject, Injectable, Logger } from "@nestjs/common";
import type { EventImageKind } from "@occasio/contracts";
import { eq } from "drizzle-orm";
import { type Actor, recordActivity } from "@/activity/activity-log.js";
import { Database } from "@/database/database.js";
import { events } from "@/database/schema.js";
import { ApiException } from "@/errors/api-exception.js";
import { ImageStorage } from "@/image/image-storage.js";
import { prepareImageInBox } from "@/image/prepare-image.js";

const BOXES = {
  // Cropped here, so staff see at once what every visitor will see.
  banner: { width: 1600, height: 800, isCropped: true },
  // Kept whole, because a poster has text up to its edges.
  poster: { width: 1600, height: 1600, isCropped: false },
};
const COLUMNS = { banner: "bannerImageId", poster: "posterImageId" } as const;

@Injectable()
export class EventImageService {
  private readonly logger = new Logger(EventImageService.name);

  constructor(
    @Inject(Database) private readonly database: Database,
    @Inject(ImageStorage) private readonly imageStorage: ImageStorage,
  ) {}

  async set(actor: Actor, eventId: string, kind: EventImageKind, file: Buffer): Promise<void> {
    const image = await prepareImageInBox(file, BOXES[kind]);
    const imageId = randomUUID();
    // Stored first, so the event never points at a picture that is not there.
    await this.imageStorage.save(actor.organizationId, "public", imageId, image);
    try {
      await this.replace(actor, eventId, kind, imageId);
    } catch (error) {
      await this.deleteFile(actor, imageId);
      throw error;
    }
  }

  async remove(actor: Actor, eventId: string, kind: EventImageKind): Promise<void> {
    await this.replace(actor, eventId, kind, null);
  }

  private async replace(
    actor: Actor,
    eventId: string,
    kind: EventImageKind,
    imageId: string | null,
  ): Promise<void> {
    const column = COLUMNS[kind];
    const previousId = await this.database.forOrganization(
      actor.organizationId,
      async (transaction) => {
        const [event] = await transaction
          .select({ imageId: events[column] })
          .from(events)
          .where(eq(events.id, eventId))
          .for("update");
        if (!event) throw new ApiException("NOT_FOUND");
        await transaction
          .update(events)
          .set({ [column]: imageId })
          .where(eq(events.id, eventId));
        await recordActivity(transaction, actor, "event.image_changed", eventId, { kind, imageId });
        return event.imageId;
      },
    );
    if (previousId) await this.deleteFile(actor, previousId);
  }

  /** Nobody can see the file any more, so a leftover one only costs a little space. */
  private async deleteFile({ organizationId }: Actor, imageId: string): Promise<void> {
    try {
      await this.imageStorage.delete(organizationId, "public", imageId);
    } catch (error) {
      this.logger.warn(`Could not delete the event picture ${imageId}: ${error}`);
    }
  }
}

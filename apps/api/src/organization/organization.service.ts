import { randomUUID } from "node:crypto";
import { Inject, Injectable, Logger } from "@nestjs/common";
import type { Organization, OrganizationDetails } from "@occasio/contracts";
import { eq } from "drizzle-orm";
import { type Actor, recordActivity } from "@/activity/activity-log.js";
import { Database } from "@/database/database.js";
import { organizations } from "@/database/schema.js";
import { ApiException } from "@/errors/api-exception.js";
import { ImageStorage } from "@/image/image-storage.js";
import { prepareImage } from "@/image/prepare-image.js";

const LOGO_MAX_SIDE_PIXELS = 512;

@Injectable()
export class OrganizationService {
  private readonly logger = new Logger(OrganizationService.name);

  constructor(
    @Inject(Database) private readonly database: Database,
    @Inject(ImageStorage) private readonly imageStorage: ImageStorage,
  ) {}

  async read(organizationId: string): Promise<Organization> {
    const [organization] = await this.database.forOrganization(organizationId, (transaction) =>
      transaction
        .select({
          slug: organizations.slug,
          nameBn: organizations.nameBn,
          nameEn: organizations.nameEn,
          shortNameBn: organizations.shortNameBn,
          shortNameEn: organizations.shortNameEn,
          logoImageId: organizations.logoImageId,
          contactPhone: organizations.contactPhone,
          contactEmail: organizations.contactEmail,
        })
        .from(organizations),
    );
    if (!organization) throw new ApiException("ORGANIZATION_UNAVAILABLE");
    return organization;
  }

  async update(actor: Actor, details: OrganizationDetails): Promise<void> {
    const { organizationId } = actor;
    await this.database.forOrganization(organizationId, async (transaction) => {
      await transaction
        .update(organizations)
        .set(details)
        .where(eq(organizations.id, organizationId));
      await recordActivity(transaction, actor, "organization.updated", organizationId, details);
    });
  }

  async setLogo(actor: Actor, file: Buffer): Promise<void> {
    const logo = await prepareImage(file, LOGO_MAX_SIDE_PIXELS);
    const imageId = randomUUID();
    // Stored first, so the organization never points at a picture that is not there.
    await this.imageStorage.save(actor.organizationId, "public", imageId, logo);
    await this.replaceLogo(actor, imageId);
  }

  async removeLogo(actor: Actor): Promise<void> {
    await this.replaceLogo(actor, null);
  }

  private async replaceLogo(actor: Actor, logoImageId: string | null): Promise<void> {
    const { organizationId } = actor;
    const previousId = await this.database.forOrganization(organizationId, async (transaction) => {
      const [previous] = await transaction
        .select({ logoImageId: organizations.logoImageId })
        .from(organizations)
        .where(eq(organizations.id, organizationId))
        .for("update");
      await transaction
        .update(organizations)
        .set({ logoImageId })
        .where(eq(organizations.id, organizationId));
      await recordActivity(transaction, actor, "organization.logo_changed", organizationId, {
        logoImageId,
      });
      return previous?.logoImageId;
    });

    if (!previousId) return;
    try {
      await this.imageStorage.delete(organizationId, "public", previousId);
    } catch (error) {
      // The new logo is already in place. A leftover file only costs a little space.
      this.logger.warn(`Could not delete the old logo ${previousId}: ${error}`);
    }
  }
}

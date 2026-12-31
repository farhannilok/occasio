import { Controller, Get, Header, Inject, Param, StreamableFile, UseGuards } from "@nestjs/common";
import { z } from "zod";
import { ApiException } from "@/errors/api-exception.js";
import { ZodPipe } from "@/http/zod-pipe.js";
import { OrganizationGuard, OrganizationId } from "@/organization/organization.guard.js";
import { ImageStorage } from "./image-storage.js";

/** Pictures that every visitor may see, such as logos. */
@Controller("images")
@UseGuards(OrganizationGuard)
export class ImageController {
  constructor(@Inject(ImageStorage) private readonly imageStorage: ImageStorage) {}

  @Get(":imageId")
  // A new picture always gets a new id, so browsers may keep this one for good.
  @Header("Cache-Control", "public, max-age=31536000, immutable")
  async read(
    @OrganizationId() organizationId: string,
    @Param("imageId", new ZodPipe(z.uuid())) imageId: string,
  ): Promise<StreamableFile> {
    const image = await this.imageStorage.read(organizationId, "public", imageId);
    if (!image) throw new ApiException("NOT_FOUND");
    return new StreamableFile(image, { type: "image/webp" });
  }
}

import {
  CreateBucketCommand,
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { Inject, Injectable } from "@nestjs/common";
import { ENV, type Env } from "@/config/env.js";

/** Public images are for everyone. Private ones are only read by code that checks who asks. */
export type ImageAccess = "public" | "private";

/**
 * Keeps each organization's images in a folder of its own. The organization always comes
 * from the web address, so one can never open another's images, even with the right id.
 */
@Injectable()
export class ImageStorage {
  private readonly client: S3Client;
  private readonly bucket: string;

  constructor(@Inject(ENV) env: Env) {
    this.bucket = env.STORAGE_BUCKET;
    this.client = new S3Client({
      endpoint: env.STORAGE_URL,
      // S3 always asks for a region. Storage outside Amazon expects this one.
      region: "us-east-1",
      forcePathStyle: true,
      credentials: {
        accessKeyId: env.STORAGE_ACCESS_KEY,
        secretAccessKey: env.STORAGE_SECRET_KEY,
      },
    });
  }

  async save(
    organizationId: string,
    access: ImageAccess,
    imageId: string,
    image: Buffer,
  ): Promise<void> {
    const upload = () =>
      this.client.send(
        new PutObjectCommand({ ...this.locate(organizationId, access, imageId), Body: image }),
      );
    try {
      await upload();
    } catch (error) {
      if (!hasName(error, "NoSuchBucket")) throw error;
      // The very first upload on a new server.
      await this.client.send(new CreateBucketCommand({ Bucket: this.bucket }));
      await upload();
    }
  }

  /** Null when there is no such image. */
  async read(
    organizationId: string,
    access: ImageAccess,
    imageId: string,
  ): Promise<Uint8Array | null> {
    try {
      const { Body } = await this.client.send(
        new GetObjectCommand(this.locate(organizationId, access, imageId)),
      );
      return Body ? await Body.transformToByteArray() : null;
    } catch (error) {
      if (hasName(error, "NoSuchKey") || hasName(error, "NoSuchBucket")) return null;
      throw error;
    }
  }

  async delete(organizationId: string, access: ImageAccess, imageId: string): Promise<void> {
    await this.client.send(new DeleteObjectCommand(this.locate(organizationId, access, imageId)));
  }

  private locate(organizationId: string, access: ImageAccess, imageId: string) {
    const folder = access === "private" ? `${organizationId}/private` : organizationId;
    return { Bucket: this.bucket, Key: `${folder}/${imageId}.webp` };
  }
}

function hasName(error: unknown, name: string): boolean {
  return error instanceof Error && error.name === name;
}

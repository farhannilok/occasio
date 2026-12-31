import sharp from "sharp";
import { ApiException } from "@/errors/api-exception.js";

// The image library knows many formats, and each one is more code an attacker could aim
// at. So everything is switched off except the three we accept.
sharp.block({ operation: ["VipsForeignLoad"] });
sharp.unblock({
  operation: ["VipsForeignLoadPngBuffer", "VipsForeignLoadJpegBuffer", "VipsForeignLoadWebpBuffer"],
});

/** A tiny file can unpack into an enormous picture and use up all memory. */
const MAX_PIXELS = 40_000_000;

/**
 * Draws the picture again as a new WebP file, no larger than the given size. Whatever
 * else was in the file is left behind: hidden data, and the place a photo was taken.
 */
export async function prepareImage(file: Buffer, maxSidePixels: number): Promise<Buffer> {
  try {
    return await sharp(file, { limitInputPixels: MAX_PIXELS })
      .autoOrient()
      .resize(maxSidePixels, maxSidePixels, { fit: "inside", withoutEnlargement: true })
      .webp({ quality: 85 })
      .toBuffer();
  } catch {
    throw new ApiException("IMAGE_INVALID");
  }
}

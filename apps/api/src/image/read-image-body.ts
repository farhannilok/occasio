import { IMAGE_MAX_BYTES, IMAGE_TYPES } from "@occasio/contracts";
import type { Request } from "express";
import { ApiException } from "@/errors/api-exception.js";

/**
 * Reads an uploaded file. Controllers call this themselves, after the login and
 * permission checks, so strangers cannot make the server collect large files.
 */
export async function readImageBody(request: Request): Promise<Buffer> {
  if (!request.is(IMAGE_TYPES)) throw new ApiException("IMAGE_INVALID");
  if (Number(request.headers["content-length"]) > IMAGE_MAX_BYTES) {
    throw new ApiException("IMAGE_TOO_LARGE");
  }

  const chunks: Buffer[] = [];
  let receivedBytes = 0;
  for await (const chunk of request) {
    // Counted as well, because the length above is only what the sender claims.
    receivedBytes += chunk.length;
    if (receivedBytes > IMAGE_MAX_BYTES) throw new ApiException("IMAGE_TOO_LARGE");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/**
 * What may be uploaded. SVG is left out on purpose: it can contain scripts. The API also
 * checks the content of the file, because anyone can give a file a wrong name or type.
 */
export const IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"];
export const IMAGE_MAX_BYTES = 5 * 1024 * 1024;

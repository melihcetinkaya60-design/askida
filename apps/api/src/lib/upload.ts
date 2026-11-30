import { fileURLToPath } from "node:url";

/** Yüklenen fotoğrafların diskteki klasörü: apps/api/uploads/. */
export const UPLOAD_DIR = fileURLToPath(new URL("../../uploads/", import.meta.url));
export const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
/** Sunucunun ürettiği dosya adı biçimi (UUID + uzantı); servis yalnızca bunlara izin verir. */
export const UPLOAD_NAME_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(jpg|png)$/;

export type ImageKind = { ext: "jpg" | "png"; mime: "image/jpeg" | "image/png" };

/** İçeriğin ilk baytlarına bakarak JPEG (FF D8 FF) / PNG (89 50 4E 47 0D 0A 1A 0A) tespiti. Uzantıya/içerik türüne güvenilmez. */
export function detectImageType(buf: Uint8Array): ImageKind | null {
  if (buf.length >= 3 && buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  const png = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a];
  if (buf.length >= png.length && png.every((b, i) => buf[i] === b)) return { ext: "png", mime: "image/png" };
  return null;
}

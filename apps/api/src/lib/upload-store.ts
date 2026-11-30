import { access, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { UPLOAD_DIR, UPLOAD_NAME_REGEX } from "./upload.js";

export async function ensureUploadDir(): Promise<void> {
  await mkdir(UPLOAD_DIR, { recursive: true });
}

/** "/uploads/<ad>" yolu bizim ürettiğimiz biçimde mi ve diskte var mı? */
export async function photoExists(url: string): Promise<boolean> {
  const name = url.startsWith("/uploads/") ? url.slice("/uploads/".length) : "";
  if (!UPLOAD_NAME_REGEX.test(name)) return false;
  try {
    await access(join(UPLOAD_DIR, name));
    return true;
  } catch {
    return false;
  }
}

/**
 * Rules for user screenshots, shared by the upload code in the browser, the
 * server actions that save them, and the conversion script.
 *
 * The database stores a storage path (`{userId}/{file}`), never a URL: the
 * bucket is private, so a viewable link has to be signed at display time. Rows
 * written before that hold a public URL, which `toScreenshotPath` still reads.
 */

export const SCREENSHOTS_BUCKET = "screenshots";
export const SCREENSHOT_MAX_BYTES = 10 * 1024 * 1024;

// The bucket enforces the same types and size; keep the two in step.
const EXTENSION_BY_TYPE: Record<string, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
};
export const SCREENSHOT_ACCEPT = Object.keys(EXTENSION_BY_TYPE).join(",");

/** Why this file cannot be uploaded, or null if it can. */
export function screenshotFileError(file: { type: string; size: number }): string | null {
  if (!EXTENSION_BY_TYPE[file.type]) return "Yalnızca PNG, JPEG veya WebP görsel yüklenebilir.";
  if (file.size > SCREENSHOT_MAX_BYTES) return "Görsel 10 MB'den büyük olamaz.";
  return null;
}

export function newScreenshotPath(userId: string, fileType: string): string {
  return `${userId}/${crypto.randomUUID()}.${EXTENSION_BY_TYPE[fileType]}`;
}

/** The storage path behind a stored value (path or legacy public URL), or null. */
export function toScreenshotPath(value: string): string | null {
  const marker = `/storage/v1/object/public/${SCREENSHOTS_BUCKET}/`;
  let path = value;
  if (/^https?:/i.test(value)) {
    const at = value.indexOf(marker);
    if (at === -1) return null;
    path = value.slice(at + marker.length).split(/[?#]/)[0];
  }
  return /^[\w-]+\/[\w.-]+$/.test(path) && !path.includes("..") ? path : null;
}

/** The path, but only if it lies in this user's own folder. */
export function ownScreenshotPath(value: string, userId: string): string | null {
  const path = toScreenshotPath(value);
  return path?.startsWith(`${userId}/`) ? path : null;
}

/** For server actions: normalizes client-sent references, or throws. */
export function assertOwnScreenshotPaths(values: string[], userId: string): string[] {
  return values.map((value) => {
    const path = ownScreenshotPath(value, userId);
    if (!path) throw new Error("Geçersiz görsel adresi.");
    return path;
  });
}

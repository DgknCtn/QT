import { createClient } from "./client";
import { SCREENSHOTS_BUCKET, newScreenshotPath, screenshotFileError } from "@/lib/storage/screenshots";

/** Uploads to the user's own folder and returns the storage path to save. */
export async function uploadScreenshot(file: File, userId: string): Promise<string> {
  const problem = screenshotFileError(file);
  if (problem) throw new Error(problem);

  const path = newScreenshotPath(userId, file.type);
  const { error } = await createClient()
    .storage.from(SCREENSHOTS_BUCKET)
    .upload(path, file, { upsert: false, contentType: file.type });
  if (error) {
    console.error("Screenshot upload failed", error);
    throw new Error("Görsel yüklenemedi. Tekrar dene.");
  }
  return path;
}

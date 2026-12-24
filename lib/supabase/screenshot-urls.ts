import "server-only";
import { createClient } from "./server";
import { SCREENSHOTS_BUCKET, ownScreenshotPath } from "@/lib/storage/screenshots";

const EXPIRES_IN_SECONDS = 600;

/**
 * Short-lived links for stored screenshots, keyed by the stored value. Signs
 * with the visitor's own session, so the storage policy applies as well. Values
 * that are not theirs, or that cannot be signed, are left out.
 */
export async function signScreenshots(values: string[], userId: string): Promise<Record<string, string>> {
  const owned = values.flatMap((value) => {
    const path = ownScreenshotPath(value, userId);
    return path ? [{ value, path }] : [];
  });
  if (owned.length === 0) return {};

  const supabase = await createClient();
  const { data, error } = await supabase.storage
    .from(SCREENSHOTS_BUCKET)
    .createSignedUrls(owned.map((o) => o.path), EXPIRES_IN_SECONDS);
  if (error) {
    console.error("Signing screenshots failed", error);
    return {};
  }
  const urlByPath = new Map(data.map((d) => [d.path, d.signedUrl]));
  return Object.fromEntries(
    owned.flatMap(({ value, path }) => {
      const url = urlByPath.get(path);
      return url ? [[value, url]] : [];
    })
  );
}

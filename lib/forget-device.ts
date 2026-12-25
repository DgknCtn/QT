import { clearAppCaches } from "@/lib/offline-cache";
import { clearAllPrepDrafts } from "@/lib/use-prep-draft";

/**
 * Local storage and the service worker's cache outlive the session, so on a
 * shared device the next person could see them.
 */
export async function forgetDevice({ everything = false } = {}): Promise<void> {
  clearAllPrepDrafts();
  if (everything) {
    try { localStorage.clear(); } catch { /* private mode: nothing is stored */ }
  }
  await clearAppCaches();
}

import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { prisma } from "@/lib/prisma";
import { SCREENSHOTS_BUCKET } from "@/lib/storage/screenshots";

async function deleteFolder(admin: SupabaseClient, folder: string): Promise<void> {
  const bucket = admin.storage.from(SCREENSHOTS_BUCKET);
  const paths: string[] = [];
  for (let offset = 0; ; offset += 100) {
    const { data, error } = await bucket.list(folder, { limit: 100, offset });
    if (error) throw error;
    for (const item of data) {
      // A folder has no id.
      if (item.id === null) await deleteFolder(admin, `${folder}/${item.name}`);
      else paths.push(`${folder}/${item.name}`);
    }
    if (data.length < 100) break;
  }
  for (let i = 0; i < paths.length; i += 100) {
    const { error } = await bucket.remove(paths.slice(i, i + 100));
    if (error) throw error;
  }
}

/**
 * Removes a person: files, then rows, then the login. The login goes last, so
 * that if a step fails they can still sign in and try again.
 */
export async function deleteUserCompletely(admin: SupabaseClient, userId: string): Promise<void> {
  // An empty id would name the whole bucket.
  if (!userId) throw new Error("No user to delete");
  await deleteFolder(admin, userId);
  await prisma.user.deleteMany({ where: { id: userId } });
  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw error;
}

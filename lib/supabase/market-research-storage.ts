import { getAdminClient } from "./admin";

export const MARKET_RESEARCH_BUCKET = "market-research";

export async function uploadMarketAttachment(
  path: string,
  fileBuffer: Buffer,
  contentType: string
): Promise<void> {
  const supabase = getAdminClient();
  const { error } = await supabase.storage
    .from(MARKET_RESEARCH_BUCKET)
    .upload(path, fileBuffer, { contentType, upsert: false });
  if (error && !error.message.toLowerCase().includes("already exists")) {
    throw new Error(error.message);
  }
}

export async function createSignedAttachmentUrl(
  path: string,
  expiresInSeconds = 3600
): Promise<string> {
  const supabase = getAdminClient();
  const { data, error } = await supabase.storage
    .from(MARKET_RESEARCH_BUCKET)
    .createSignedUrl(path, expiresInSeconds);
  if (error || !data) throw new Error(error?.message ?? "Failed to create signed URL");
  return data.signedUrl;
}

export async function createSignedAttachmentUrls(
  paths: string[],
  expiresInSeconds = 3600
): Promise<Record<string, string>> {
  if (paths.length === 0) return {};
  const supabase = getAdminClient();
  const { data, error } = await supabase.storage
    .from(MARKET_RESEARCH_BUCKET)
    .createSignedUrls(paths, expiresInSeconds);
  if (error || !data) throw new Error(error?.message ?? "Failed to create signed URLs");
  const map: Record<string, string> = {};
  for (const entry of data) {
    if (entry.path && entry.signedUrl) map[entry.path] = entry.signedUrl;
  }
  return map;
}

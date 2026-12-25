import { createClient as createAdminClient, type SupabaseClient } from "@supabase/supabase-js";
import WebSocket from "ws";

let adminClient: SupabaseClient | null = null;

/**
 * Server-only client that bypasses every storage and auth policy. Requires
 * SUPABASE_SERVICE_ROLE_KEY -- never import this from client components, and
 * check whose data it is before calling it.
 */
export function getAdminClient(): SupabaseClient {
  if (adminClient) return adminClient;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set."
    );
  }
  adminClient = createAdminClient(url, serviceKey, {
    auth: { persistSession: false },
    // Only used server-side for storage uploads/signed URLs -- provide a ws-based
    // transport so client construction doesn't require native WebSocket (Node < 22).
    realtime: { transport: WebSocket as never },
  });
  return adminClient;
}

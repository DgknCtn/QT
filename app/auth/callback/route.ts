import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { logAuthError } from "@/lib/auth/messages";
import { createClient } from "@/lib/supabase/server";

/**
 * Where emailed links land. `code` comes from flows this browser started;
 * `token_hash` comes from email templates and also works in another browser,
 * which panel invitations need.
 */
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;

  const supabase = await createClient();
  let error: { code?: string; status?: number } | null = { code: "missing_token" };
  if (code) ({ error } = await supabase.auth.exchangeCodeForSession(code));
  else if (tokenHash && type) ({ error } = await supabase.auth.verifyOtp({ token_hash: tokenHash, type }));

  if (error) {
    logAuthError("callback", error);
    return NextResponse.redirect(`${origin}/login?error=link`);
  }

  // Matched against the one allowed value, so `next` cannot redirect elsewhere.
  const needsPassword =
    type === "recovery" || type === "invite" || searchParams.get("next") === "/reset-password";
  return NextResponse.redirect(`${origin}${needsPassword ? "/reset-password" : "/dashboard"}`);
}

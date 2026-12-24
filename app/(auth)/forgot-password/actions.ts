"use server";

import { headers } from "next/headers";
import { logAuthError } from "@/lib/auth/messages";
import { createClient } from "@/lib/supabase/server";

type State = { error: string; sent: boolean };

export async function requestPasswordReset(_prev: State, formData: FormData): Promise<State> {
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "E-posta adresini gir.", sent: false };

  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/auth/callback?next=/reset-password`,
  });

  // The answer is the same either way, so it cannot reveal who has an account.
  if (error) logAuthError("reset-request", error);
  return { error: "", sent: true };
}

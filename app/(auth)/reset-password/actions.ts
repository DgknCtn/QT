"use server";

import { redirect } from "next/navigation";
import { MIN_PASSWORD_LENGTH, authErrorMessage } from "@/lib/auth/messages";
import { createClient } from "@/lib/supabase/server";

type State = { error: string };

/** Sets the password for the session that the emailed link opened. */
export async function updatePassword(_prev: State, formData: FormData): Promise<State> {
  const password = String(formData.get("password") ?? "");
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { error: `Şifre en az ${MIN_PASSWORD_LENGTH} karakter olmalı.` };
  }
  if (password !== formData.get("confirm")) return { error: "Şifreler eşleşmiyor." };

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  if (error) {
    return { error: authErrorMessage("reset", error, "Şifre değiştirilemedi. Yeni bir bağlantı iste.") };
  }

  // Whoever knew the old password should not stay signed in elsewhere.
  await supabase.auth.signOut({ scope: "others" });
  redirect("/dashboard");
}

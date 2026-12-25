"use server";

import { redirect } from "next/navigation";
import { authErrorMessage } from "@/lib/auth/messages";
import { createClient } from "@/lib/supabase/server";

/** `email` comes back because React clears the form after every attempt. */
type State = { error: string; email?: string };

export async function login(_prev: State, formData: FormData): Promise<State> {
  const supabase = await createClient();

  const email = String(formData.get("email") ?? "").trim();
  const { error } = await supabase.auth.signInWithPassword({
    email,
    password: String(formData.get("password") ?? ""),
  });

  if (error) {
    return { error: authErrorMessage("login", error, "Giriş yapılamadı. Biraz sonra tekrar dene."), email };
  }

  redirect("/dashboard");
}

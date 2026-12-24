"use server";

import { redirect } from "next/navigation";
import { authErrorMessage } from "@/lib/auth/messages";
import { createClient } from "@/lib/supabase/server";

type State = { error: string };

export async function login(_prev: State, formData: FormData): Promise<State> {
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });

  if (error) {
    return { error: authErrorMessage("login", error, "Giriş yapılamadı. Biraz sonra tekrar dene.") };
  }

  redirect("/dashboard");
}

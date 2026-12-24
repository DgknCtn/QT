"use client";

import { useActionState } from "react";
import { MIN_PASSWORD_LENGTH } from "@/lib/auth/messages";
import { AuthCard, AuthError, AuthSubmit } from "../auth-card";
import { PasswordField } from "../auth-fields";
import { updatePassword } from "./actions";

export default function ResetPasswordPage() {
  const [state, formAction, pending] = useActionState(updatePassword, { error: "" });

  return (
    <AuthCard title="Yeni şifre belirle">
      <form action={formAction} className="space-y-4">
        <PasswordField label="Yeni şifre" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} placeholder={`En az ${MIN_PASSWORD_LENGTH} karakter`} />
        <PasswordField label="Yeni şifre (tekrar)" name="confirm" autoComplete="new-password" minLength={MIN_PASSWORD_LENGTH} />
        {state.error && <AuthError>{state.error}</AuthError>}
        <AuthSubmit pending={pending}>Şifreyi kaydet</AuthSubmit>
      </form>
    </AuthCard>
  );
}

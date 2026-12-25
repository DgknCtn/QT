"use client";

import { useActionState } from "react";
import { AuthCard, AuthError, AuthSubmit, AuthText } from "../auth-card";
import { TextField } from "../auth-fields";
import { requestPasswordReset } from "./actions";

export default function ForgotPasswordPage() {
  const [state, formAction, pending] = useActionState(requestPasswordReset, { error: "", sent: false });

  if (state.sent) {
    return (
      <AuthCard title="E-postanı kontrol et">
        <AuthText>Bu adresle bir hesap varsa sıfırlama bağlantısı gönderildi. Bağlantıyı bu tarayıcıda aç.</AuthText>
      </AuthCard>
    );
  }

  return (
    <AuthCard title="Şifreni sıfırla">
      <form action={formAction} className="space-y-4">
        <AuthText>Sana yeni şifre belirleyebileceğin bir bağlantı gönderelim.</AuthText>
        <TextField label="E-posta" name="email" type="email" required autoComplete="email" autoFocus />
        {state.error && <AuthError>{state.error}</AuthError>}
        <AuthSubmit pending={pending}>Bağlantı gönder</AuthSubmit>
      </form>
    </AuthCard>
  );
}

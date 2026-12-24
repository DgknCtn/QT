import { AuthCard, AuthText } from "../auth-card";

// Accounts are created by invitation from the Supabase panel. This page only
// explains that; sign-ups themselves are switched off in the Auth settings.
export default function SignupPage() {
  return (
    <AuthCard title="Kayıt kapalı">
      <AuthText>Yeni hesaplar yalnızca davetle açılıyor. Davet aldıysan e-postandaki bağlantıyı kullan.</AuthText>
    </AuthCard>
  );
}

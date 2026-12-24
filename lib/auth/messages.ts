type AuthError = { code?: string; status?: number };

export const MIN_PASSWORD_LENGTH = 8;

/** Our own wording for known causes; anything else gets the caller's fallback. */
const MESSAGE_BY_CODE: Record<string, string> = {
  invalid_credentials: "E-posta veya şifre hatalı.",
  weak_password: "Bu şifre yeterince güçlü değil. Daha uzun, tahmin edilmesi zor bir şifre seç.",
  same_password: "Yeni şifre eskisinden farklı olmalı.",
};

/**
 * What to show for a Supabase Auth failure. The provider's own message can
 * expose internals or whether an account exists, so it only goes to the log.
 */
export function authErrorMessage(action: string, error: AuthError, fallback: string): string {
  logAuthError(action, error);
  if (error.status === 429) return "Çok fazla deneme yapıldı. Birkaç dakika sonra tekrar dene.";
  return MESSAGE_BY_CODE[error.code ?? ""] ?? fallback;
}

export function logAuthError(action: string, error: AuthError) {
  console.error("Auth failure", { action, code: error.code, status: error.status });
}

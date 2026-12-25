"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui-kit/button";
import { Modal } from "@/components/ui-kit/modal";
import { forgetDevice } from "@/lib/forget-device";
import { createClient } from "@/lib/supabase/client";
import { deleteMyAccount } from "./actions";

const EXPORTS = [
  { href: "/api/account/export", label: "Tüm verim (JSON)" },
  { href: "/api/trades/export", label: "Günlük (CSV)" },
  { href: "/api/positions/export", label: "İşlemler (CSV)" },
];

/** What a person can do with their own data: take it with them, or have it removed. */
export function DataCard() {
  const router = useRouter();
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  function remove(formData: FormData) {
    setError("");
    startTransition(async () => {
      const result = await deleteMyAccount(String(formData.get("password") ?? "")).catch(() => null);
      if (!result?.ok) {
        setError(result?.error ?? "Hesap silinemedi. Tekrar dene.");
        return;
      }
      // The account is gone; only this browser's copy of the session is left.
      await createClient().auth.signOut({ scope: "local" }).catch(() => {});
      await forgetDevice({ everything: true });
      router.replace("/login");
      router.refresh();
    });
  }

  return (
    <section className="rounded-xl border p-5 space-y-4" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
      <h2 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>Verilerim</h2>
      <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
        Kayıtlarını indirebilir veya hesabını tamamen silebilirsin.{" "}
        <Link href="/privacy" className="underline" style={{ color: "var(--color-accent)" }}>Verilerin nasıl saklanıyor?</Link>
      </p>
      <div className="flex flex-wrap gap-2">
        {EXPORTS.map((e) => (
          <a key={e.href} href={e.href} download className="rounded-lg border px-3 py-2 text-xs font-medium" style={{ borderColor: "var(--color-bg-border)", color: "var(--color-text-secondary)" }}>
            {e.label}
          </a>
        ))}
      </div>
      <Button variant="danger" onClick={() => { setError(""); setAsking(true); }}>Hesabımı sil</Button>

      {asking && (
        <Modal
          title="Hesabın silinsin mi?"
          description="Bütün işlemlerin, günlüğün, hazırlıkların ve ekran görüntülerin silinir. Geri alınamaz; önce verini indirmeni öneririz."
          onClose={() => { if (!pending) setAsking(false); }}
          className="max-w-sm"
        >
          <form onSubmit={(e) => { e.preventDefault(); remove(new FormData(e.currentTarget)); }} className="space-y-4">
            <label className="block">
              <span className="block text-xs mb-1.5" style={{ color: "var(--color-text-secondary)" }}>Onaylamak için şifren</span>
              <input name="password" type="password" required autoComplete="current-password" className="field-input" />
            </label>
            {error && <p role="alert" className="text-xs text-danger">{error}</p>}
            <div className="flex justify-end gap-2">
              <Button onClick={() => setAsking(false)} disabled={pending}>Vazgeç</Button>
              <Button type="submit" variant="danger" disabled={pending}>{pending ? "Siliniyor…" : "Kalıcı olarak sil"}</Button>
            </div>
          </form>
        </Modal>
      )}
    </section>
  );
}

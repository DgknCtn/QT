import Image from "next/image";
import Link from "next/link";
import { AuthBackground } from "./auth-background";

/** Centered single-card screen for the smaller auth steps. */
export function AuthCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="min-h-screen relative overflow-hidden flex items-center justify-center px-4">
      <AuthBackground />
      <div className="relative z-10 w-full max-w-sm space-y-4">
        <Image src="/qtlogo.png" alt="QT" width={48} height={48} className="mx-auto rounded-xl" />
        <div className="auth-card rounded-3xl p-7">
          <h1 className="text-lg font-semibold mb-2" style={{ color: "var(--color-text-primary)" }}>{title}</h1>
          {children}
        </div>
        <Link href="/login" className="block text-center text-sm hover:underline" style={{ color: "var(--color-accent)" }}>
          Giriş sayfasına dön
        </Link>
      </div>
    </div>
  );
}

export function AuthText({ children }: { children: React.ReactNode }) {
  return <p className="text-sm" style={{ color: "rgba(255,255,255,0.6)" }}>{children}</p>;
}

export function AuthError({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="text-xs rounded-lg px-3 py-2.5" style={{ background: "rgba(239,68,68,0.12)", color: "var(--color-danger)" }}>
      {children}
    </p>
  );
}

export function AuthSubmit({ pending, children }: { pending: boolean; children: React.ReactNode }) {
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full rounded-xl py-3 text-sm font-semibold transition-opacity disabled:opacity-60"
      style={{ background: "linear-gradient(135deg, var(--color-accent), #3b6fd4)", color: "#fff" }}
    >
      {pending ? "Bekle…" : children}
    </button>
  );
}

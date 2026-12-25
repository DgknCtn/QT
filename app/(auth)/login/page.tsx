"use client";

import { use, useActionState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Loader2, ArrowRight } from "lucide-react";
import { login } from "./actions";
import { AuthBackground } from "../auth-background";
import { AuthError } from "../auth-card";
import { TextField, PasswordField } from "../auth-fields";

export default function LoginPage({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const linkFailed = use(searchParams).error === "link";
  const [state, formAction, pending] = useActionState(login, {
    error: linkFailed ? "Bağlantı geçersiz veya süresi dolmuş. Yeni bir bağlantı iste." : "",
  });

  return (
    <div className="min-h-screen relative overflow-hidden flex flex-col">
      <AuthBackground />
      <div className="relative z-10 flex flex-col flex-1">

      {/* Top-left brand */}
      <div className="flex items-center gap-2.5 px-6 md:px-10 pt-6">
        <Image src="/qtlogo.png" alt="QT" width={30} height={30} className="rounded-lg" priority />
        <span className="text-sm font-semibold tracking-[0.2em] uppercase" style={{ color: "rgba(255,255,255,0.75)" }}>
          Quarterly Theory
        </span>
      </div>

      {/* Content */}
      <div className="flex-1 flex items-center px-6 md:px-10 lg:px-16">
        <div className="w-full grid lg:grid-cols-2 items-center gap-12">
          {/* Left: headline */}
          <div className="hidden lg:block">
            <h1 className="font-serif leading-[0.95]" style={{ fontSize: "clamp(3rem, 6vw, 5.5rem)", color: "var(--color-text-primary)" }}>
              time is
              <br />
              <span className="italic" style={{ color: "rgba(255,255,255,0.45)" }}>everything.</span>
            </h1>
          </div>

          {/* Right: sign-in card */}
          <div className="w-full max-w-md mx-auto lg:ml-auto">
            <div className="auth-card rounded-3xl p-7 md:p-8">
              <p className="text-xs font-semibold uppercase tracking-[0.25em] mb-3" style={{ color: "var(--color-accent)" }}>Giriş yap</p>
              <h2 className="text-2xl font-bold mb-1.5" style={{ color: "var(--color-text-primary)" }}>Hesabına giriş yap</h2>
              <p className="text-sm mb-6" style={{ color: "rgba(255,255,255,0.5)" }}>Devam etmek için bilgilerini gir.</p>

              <form action={formAction} className="space-y-4">
                <TextField label="E-posta" name="email" type="email" defaultValue={state.email} required autoComplete="email" autoFocus placeholder="trader@qt.io" />
                <PasswordField autoComplete="current-password" />

                {state?.error && <AuthError>{state.error}</AuthError>}

                <button
                  type="submit"
                  disabled={pending}
                  className="w-full flex items-center justify-center gap-2 rounded-xl py-3 text-sm font-semibold transition-opacity disabled:opacity-60"
                  style={{ background: "linear-gradient(135deg, var(--color-accent), #3b6fd4)", color: "#fff" }}
                >
                  {pending ? <Loader2 size={15} className="animate-spin" /> : null}
                  {pending ? "Giriş yapılıyor…" : "Devam et"}
                  {!pending && <ArrowRight size={15} />}
                </button>
              </form>

              <div className="mt-6 pt-5" style={{ borderTop: "1px solid rgba(255,255,255,0.08)" }}>
                <p className="text-center text-xs" style={{ color: "rgba(255,255,255,0.45)" }}>
                  <Link href="/forgot-password" className="font-medium hover:underline" style={{ color: "var(--color-accent)" }}>Şifremi unuttum</Link>
                  {" · "}
                  <Link href="/privacy" className="font-medium hover:underline" style={{ color: "var(--color-accent)" }}>Gizlilik</Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}

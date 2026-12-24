"use client";

import { useState, useTransition } from "react";
import { confirmNoTrades } from "@/app/(app)/trade-log/actions";

/** For a day with nothing to import, so that the guard need not stay unknown. */
export function NoTradesButton() {
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        setFailed(false);
        startTransition(async () => {
          try {
            await confirmNoTrades();
          } catch {
            setFailed(true);
          }
        });
      }}
      className="px-2 py-1 rounded border disabled:opacity-60"
      style={{ borderColor: "var(--color-bg-border)", color: "var(--color-text-primary)" }}
    >
      {pending ? "Kaydediliyor…" : failed ? "Olmadı, tekrar dene" : "Bugün işlem yapmadım"}
    </button>
  );
}

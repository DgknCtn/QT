"use client";

import { useState, useTransition } from "react";
import { undoImport } from "@/app/(app)/trade-log/actions";

export function UndoImportButton({ batchId, count }: { batchId: string; count: number }) {
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState(false);
  const [pending, startTransition] = useTransition();

  function undo() {
    setError(false);
    startTransition(async () => {
      try {
        await undoImport(batchId);
      } catch {
        setError(true);
      }
    });
  }

  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className="flex-shrink-0 underline" style={{ color: "var(--color-text-muted)" }}>
        Geri al
      </button>
    );
  }
  return (
    <div className="flex-shrink-0 text-right space-y-1">
      <p style={{ color: "var(--color-danger)" }}>
        {error ? "Geri alınamadı, tekrar dene." : `${count} pozisyon, notlarıyla birlikte silinecek.`}
      </p>
      <button type="button" onClick={undo} disabled={pending} className="font-medium disabled:opacity-60" style={{ color: "var(--color-danger)" }}>
        {pending ? "Siliniyor…" : "Evet, sil"}
      </button>
      <button type="button" onClick={() => setAsking(false)} disabled={pending} className="ml-3">Vazgeç</button>
    </div>
  );
}

"use client";

import { ConfirmButton } from "@/components/ui-kit/confirm-button";
import { useTransition } from "react";
import { deleteLevel, toggleLevelStatus } from "./actions";
import type { LevelStatus } from "@prisma/client";

export function DeleteLevelButton({ levelId }: { levelId: string }) {
  return (
    <ConfirmButton
      question="Bu level silinsin mi?"
      onConfirm={() => deleteLevel(levelId)}
      className="px-2 py-1 rounded text-xs disabled:opacity-50"
      style={{ background: "var(--color-bg-surface)", color: "var(--color-danger)", border: "1px solid var(--color-bg-border)" }}
    >
      Sil
    </ConfirmButton>
  );
}

export function ToggleStatusButton({ levelId, status }: { levelId: string; status: LevelStatus }) {
  const [pending, startTransition] = useTransition();
  const label = status === "ACTIVE" ? "Devre Dışı" : "Aktifleştir";
  return (
    <button
      disabled={pending}
      onClick={() => startTransition(() => toggleLevelStatus(levelId, status))}
      className="px-2 py-1 rounded text-xs disabled:opacity-50"
      style={{ background: "var(--color-bg-surface)", color: "var(--color-text-muted)", border: "1px solid var(--color-bg-border)" }}
    >
      {pending ? "…" : label}
    </button>
  );
}

"use client";

import { ConfirmButton } from "@/components/ui-kit/confirm-button";
import { deletePlaybook } from "../actions";

export function DeletePlaybookButton({ id }: { id: string }) {
  return (
    <ConfirmButton
      question="Bu setup silinsin mi?"
      onConfirm={() => deletePlaybook(id)}
      className="px-3 py-1.5 rounded-lg text-xs font-medium border"
      style={{ borderColor: "var(--color-bg-border)", color: "var(--color-danger)", background: "var(--color-bg-elevated)" }}
    >
      Sil
    </ConfirmButton>
  );
}

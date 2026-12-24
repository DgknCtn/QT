"use client";

import { Trash2 } from "lucide-react";
import { ConfirmButton } from "@/components/ui-kit/confirm-button";
import { deleteBrokerTrade } from "./actions";

export function DeleteBrokerTradeButton({ id }: { id: string }) {
  return (
    <ConfirmButton
      question="Bu işlem silinsin mi?"
      onConfirm={() => deleteBrokerTrade(id)}
      aria-label="İşlemi sil"
      className="p-1 max-md:px-3 rounded transition-colors hover:text-red-500 disabled:opacity-50"
      style={{ color: "var(--color-text-muted)" }}
    >
      <Trash2 size={12} aria-hidden="true" />
    </ConfirmButton>
  );
}

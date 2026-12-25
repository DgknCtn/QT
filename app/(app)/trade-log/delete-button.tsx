"use client";

import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { ConfirmButton } from "@/components/ui-kit/confirm-button";
import { deleteBrokerTrade } from "./actions";

export function DeleteBrokerTradeButton({ id, leave = false }: { id: string; /** On the position's own page: go back to the list. */ leave?: boolean }) {
  const router = useRouter();
  return (
    <ConfirmButton
      question="Bu işlem silinsin mi?"
      onConfirm={async () => {
        await deleteBrokerTrade(id);
        if (leave) router.replace("/trade-log");
      }}
      aria-label="İşlemi sil"
      className="p-1 max-md:px-3 rounded transition-colors hover:text-red-500 disabled:opacity-50"
      style={{ color: "var(--color-text-muted)" }}
    >
      <Trash2 size={12} aria-hidden="true" />
    </ConfirmButton>
  );
}

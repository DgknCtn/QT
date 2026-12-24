"use client";

import { deletePlaybook } from "../actions";

export function DeletePlaybookButton({ id }: { id: string }) {
  return (
    <form action={deletePlaybook.bind(null, id)}>
      <button type="submit"
        className="px-3 py-1.5 rounded-lg text-xs font-medium border"
        style={{ borderColor: "var(--color-bg-border)", color: "#ef4444", background: "var(--color-bg-elevated)" }}
        onClick={(e) => { if (!confirm("Bu setup silinsin mi?")) e.preventDefault(); }}>
        Sil
      </button>
    </form>
  );
}

export function CommitmentNote({ text }: { text: string }) {
  return (
    <div className="rounded-xl border px-4 py-3" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-accent)" }}>
      <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Geçen hafta kendine verdiğin söz</p>
      <p className="text-sm mt-0.5 whitespace-pre-line" style={{ color: "var(--color-text-primary)" }}>{text}</p>
    </div>
  );
}



export function Card({ id, title, children }: { id?: string; title?: string; children: React.ReactNode }) {
  return (
    <div
      id={id}
      className="rounded-xl border p-4 space-y-3"
      style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)", scrollMarginTop: 160 }}
    >
      {title && (
        <p className="text-xs font-semibold uppercase tracking-wide"
          style={{ color: "var(--color-text-muted)" }}>{title}</p>
      )}
      {children}
    </div>
  );
}

export function Callout({ children, variant = "accent" }: { children: React.ReactNode; variant?: "accent" | "warn" | "success" }) {
  const styles = {
    accent:  { background: "rgba(99,102,241,0.06)",  borderColor: "rgba(99,102,241,0.25)" },
    warn:    { background: "rgba(245,158,11,0.06)",  borderColor: "rgba(245,158,11,0.3)" },
    success: { background: "rgba(52,201,126,0.06)",  borderColor: "rgba(52,201,126,0.3)" },
  };
  return (
    <div className="rounded-xl border p-4" style={styles[variant]}>{children}</div>
  );
}

export function Table({ headers, rows }: { headers: string[]; rows: string[][] }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs border-collapse">
        <thead>
          <tr style={{ background: "var(--color-bg-surface)" }}>
            {headers.map((h, i) => (
              <th key={i} className="text-left px-3 py-2 font-semibold border"
                style={{ borderColor: "var(--color-bg-border)", color: "var(--color-text-secondary)" }}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, ri) => (
            <tr key={ri}>
              {row.map((cell, ci) => (
                <td key={ci} className="px-3 py-2 border"
                  style={{ borderColor: "var(--color-bg-border)", color: "var(--color-text-secondary)" }}>{cell}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="text-sm font-semibold mt-2" style={{ color: "var(--color-text-primary)" }}>{children}</p>
  );
}

export function Rule({ children }: { children: React.ReactNode }) {
  return (
    <li className="text-sm leading-relaxed" style={{ color: "var(--color-text-secondary)" }}>{children}</li>
  );
}

// ─── TAB CONTENTS ──────────────────────────────────────────────────────────

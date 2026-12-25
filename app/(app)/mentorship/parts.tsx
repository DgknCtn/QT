import Link from "next/link";
import { ArrowLeft, FileText, Image as ImageIcon, Link2, Video } from "lucide-react";
import { ProgressBar } from "@/components/ui-kit/progress-bar";
import { tint } from "@/lib/tint";
import { cn } from "@/lib/utils";

export const HTTPS_ONLY = { pattern: "https://.*", title: "Bağlantı https:// ile başlamalı" };

export const RESOURCE_LABELS: Record<string, string> = { VIDEO: "Video", DOCUMENT: "Doküman", LINK: "Bağlantı", IMAGE: "Görsel" };

export function ResourceIcon({ type }: { type: string }) {
  const Icon = { VIDEO: Video, DOCUMENT: FileText, IMAGE: ImageIcon }[type] ?? Link2;
  return <Icon size={14} className="shrink-0 text-accent" aria-hidden="true" />;
}

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="inline-flex items-center gap-1.5 text-xs text-muted hover:underline">
      <ArrowLeft size={12} aria-hidden="true" /> {children}
    </Link>
  );
}

export function Card({ title, aside, className, children }: { title?: string; aside?: React.ReactNode; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("rounded-xl border p-4 sm:p-5 space-y-4", className)} style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
      {title && (
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-primary">{title}</h2>
          {aside}
        </div>
      )}
      {children}
    </section>
  );
}

/** Rows in one box, with a line between them. */
export function List({ title, aside, empty, children }: { title: string; aside?: React.ReactNode; empty: string; children: React.ReactNode[] }) {
  return (
    <section className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-primary">{title}</h2>
        {aside}
      </div>
      {children.length === 0 ? (
        <p className="rounded-xl border border-dashed px-4 py-6 text-center text-sm text-muted" style={{ borderColor: "var(--color-bg-border)" }}>{empty}</p>
      ) : (
        <div className="overflow-hidden rounded-xl border divide-y divide-[var(--color-bg-border)]" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
          {children}
        </div>
      )}
    </section>
  );
}

const TONES = { good: "var(--color-success)", wait: "var(--color-warning)", bad: "var(--color-danger)" };

export function Pill({ tone, children }: { tone: keyof typeof TONES; children: React.ReactNode }) {
  return (
    <span className="shrink-0 rounded px-2 py-0.5 text-xs font-medium" style={{ color: TONES[tone], background: tint(TONES[tone], 12) }}>
      {children}
    </span>
  );
}

export function StatusPill({ status }: { status: string }) {
  if (status === "ACTIVE") return <Pill tone="good">Aktif</Pill>;
  if (status === "PENDING") return <Pill tone="wait">Onay bekliyor</Pill>;
  return <Pill tone="bad">Erişimi yok</Pill>;
}

export function LessonProgress({ done, total }: { done: number; total: number }) {
  const pct = total > 0 ? Math.round((done / total) * 100) : 0;
  return (
    <div>
      <div className="mb-1.5 flex items-center justify-between text-xs">
        <span className="text-muted">{done}/{total} ders</span>
        <span className="font-medium" style={{ color: total > 0 && done === total ? "var(--color-success)" : "var(--color-text-secondary)" }}>
          {total > 0 && done === total ? "Tamamlandı" : `%${pct}`}
        </span>
      </div>
      <ProgressBar value={done} max={total} />
    </div>
  );
}

export function Field({ label, optional, children }: { label: string; optional?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="step-label">{label}{optional && <span className="text-muted"> (isteğe bağlı)</span>}</span>
      {children}
    </label>
  );
}

export const smallAction = "inline-flex items-center justify-center gap-1.5 max-md:min-h-11 rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors hover-surface border-[var(--color-bg-border)] text-secondary";
export const iconAction = "rounded p-1.5 text-muted transition-colors hover:text-red-500";

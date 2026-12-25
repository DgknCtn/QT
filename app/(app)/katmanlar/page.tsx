"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Circle, Search, X, ChevronDown } from "lucide-react";
import { EDU_TABS, EDU_SECTIONS, EDU_SECTION_COUNT, sectionsByTab, searchSections, type EduTab, type EduSection } from "./sections";
import { useReadProgress } from "./use-read-progress";
import { MasterOzet } from "./content/master-ozet";
import { Katman1 } from "./content/katman-1";
import { Katman2 } from "./content/katman-2";
import { Katman3 } from "./content/katman-3";
import { Katman4 } from "./content/katman-4";
import { Katman5 } from "./content/katman-5";

type Tab = EduTab;

// ─── Reusable layout pieces ────────────────────────────────────────────────

function SearchBox({ onJump }: { onJump: (s: EduSection) => void }) {
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);
  const results = useMemo(() => searchSections(q).slice(0, 8), [q]);

  useEffect(() => {
    const onDoc = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, []);

  const tabLabel = (t: EduTab) => EDU_TABS.find((x) => x.id === t)?.label ?? t;

  return (
    <div ref={boxRef} className="relative">
      <div className="flex items-center gap-2 rounded-lg border px-3 py-2"
        style={{ background: "var(--color-bg-surface)", borderColor: "var(--color-bg-border)" }}>
        <Search size={14} style={{ color: "var(--color-text-muted)" }} />
        <input aria-label="Ara: SSMT, DFR, checklist, entry"
          value={q}
          onChange={(e) => { setQ(e.target.value); setOpen(true); }}
          onFocus={() => setOpen(true)}
          placeholder="Ara: SSMT, DFR, checklist, entry…"
          className="flex-1 bg-transparent text-sm outline-none"
          style={{ color: "var(--color-text-primary)" }}
        />
        {q && (
          <button onClick={() => { setQ(""); setOpen(false); }} aria-label="Temizle">
            <X size={14} style={{ color: "var(--color-text-muted)" }} />
          </button>
        )}
      </div>

      {open && q && (
        <div className="absolute z-30 mt-1 w-full rounded-lg border overflow-hidden shadow-lg"
          style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
          {results.length === 0 ? (
            <p className="px-3 py-2.5 text-xs" style={{ color: "var(--color-text-muted)" }}>Sonuç yok</p>
          ) : (
            results.map((s) => (
              <button
                key={s.id}
                onClick={() => { onJump(s); setOpen(false); setQ(""); }}
                className="w-full text-left px-3 py-2.5 flex items-center justify-between gap-2 transition-colors hover:bg-[var(--color-bg-hover)]"
              >
                <span className="text-xs" style={{ color: "var(--color-text-primary)" }}>{s.title}</span>
                <span className="text-[10px] px-1.5 py-0.5 rounded flex-shrink-0"
                  style={{ background: "var(--color-bg-surface)", color: "var(--color-text-muted)" }}>{tabLabel(s.tab)}</span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}

// ─── İçindekiler (ToC) ─────────────────────────────────────────────────────

function TableOfContents({
  tab, isRead, toggle, onJump,
}: {
  tab: EduTab;
  isRead: (id: string) => boolean;
  toggle: (id: string) => void;
  onJump: (s: EduSection) => void;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const sections = sectionsByTab(tab);
  const readCount = sections.filter((s) => isRead(s.id)).length;

  return (
    <div className="rounded-xl border" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
      <button
        onClick={() => setCollapsed((c) => !c)}
        className="w-full flex items-center justify-between px-3 py-2.5"
      >
        <span className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>
          İçindekiler · {readCount}/{sections.length}
        </span>
        <ChevronDown size={14} style={{ color: "var(--color-text-muted)", transform: collapsed ? "rotate(-90deg)" : "none", transition: "transform 150ms" }} />
      </button>
      {!collapsed && (
        <div className="px-2 pb-2 space-y-0.5">
          {sections.map((s) => {
            const done = isRead(s.id);
            return (
              <div key={s.id} className="flex items-center gap-1.5 rounded-lg px-1.5 py-1 transition-colors hover:bg-[var(--color-bg-hover)]">
                <button onClick={() => toggle(s.id)} aria-label={done ? "Okunmadı işaretle" : "Okundu işaretle"} className="flex-shrink-0">
                  {done
                    ? <CheckCircle2 size={15} style={{ color: "var(--color-success)" }} />
                    : <Circle size={15} style={{ color: "var(--color-text-muted)" }} />}
                </button>
                <button
                  onClick={() => onJump(s)}
                  className="flex-1 text-left text-xs leading-tight truncate"
                  style={{ color: done ? "var(--color-text-muted)" : "var(--color-text-secondary)" }}
                  title={s.title}
                >
                  {s.title}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

// ─── MAIN PAGE ─────────────────────────────────────────────────────────────

export default function KatmanlarPage() {
  const [active, setActive] = useState<Tab>("ozet");
  const { ready, isRead, toggle } = useReadProgress();
  const pendingScroll = useRef<string | null>(null);

  const scrollToId = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  // Sekme değişince beklemedeki scroll'u uygula (içerik yeni render olduğundan)
  useEffect(() => {
    if (pendingScroll.current) {
      const id = pendingScroll.current;
      pendingScroll.current = null;
      requestAnimationFrame(() => scrollToId(id));
    }
  }, [active]);

  const jumpTo = (s: EduSection) => {
    if (s.tab === active) {
      scrollToId(s.id);
    } else {
      pendingScroll.current = s.id;
      setActive(s.tab);
    }
  };

  const totalRead = ready ? EDU_SECTIONS.filter((s) => isRead(s.id)).length : 0;
  const tabSections = sectionsByTab(active);
  const tabRead = tabSections.filter((s) => isRead(s.id)).length;
  const tabPct = tabSections.length ? Math.round((tabRead / tabSections.length) * 100) : 0;

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      {/* Sticky üst blok: başlık + arama + sekmeler + ilerleme */}
      <div
        className="sticky top-0 z-20 -mx-1 px-1 pt-1 pb-2 space-y-3"
        style={{ background: "var(--color-bg-base)" }}
      >
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs mb-0.5" style={{ color: "var(--color-text-muted)" }}>Quarterly Theory</p>
            <h1 className="text-xl font-semibold" style={{ color: "var(--color-text-primary)" }}>Eğitim</h1>
          </div>
          <p className="text-xs" style={{ color: "var(--color-text-muted)" }} suppressHydrationWarning>
            {ready ? `Toplam ${totalRead}/${EDU_SECTION_COUNT} okundu` : ""}
          </p>
        </div>

        <SearchBox onJump={jumpTo} />

        {/* Tab bar — her sekmede okundu/sayı rozeti */}
        <div className="overflow-x-auto -mx-1 px-1">
          <div className="flex gap-1 min-w-max pb-1">
            {EDU_TABS.map((tab) => {
              const secs = sectionsByTab(tab.id);
              const r = ready ? secs.filter((s) => isRead(s.id)).length : 0;
              const isActive = active === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActive(tab.id)}
                  className="px-3 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap flex-shrink-0 flex items-center gap-1.5"
                  style={{
                    background: isActive ? "var(--color-accent-strong)" : "var(--color-bg-elevated)",
                    color: isActive ? "#fff" : "var(--color-text-secondary)",
                    border: `1px solid ${isActive ? "var(--color-accent)" : "var(--color-bg-border)"}`,
                  }}
                >
                  {tab.label}
                  <span
                    className="text-[10px] px-1 rounded"
                    suppressHydrationWarning
                    style={{
                      background: isActive ? "rgba(0,0,0,0.2)" : "var(--color-bg-surface)",
                      color: isActive ? "#fff" : (r === secs.length && r > 0 ? "var(--color-success)" : "var(--color-text-muted)"),
                    }}
                  >
                    {r}/{secs.length}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Okuma ilerleme çubuğu (aktif sekme) */}
        <div className="h-1 rounded-full overflow-hidden" style={{ background: "var(--color-bg-border)" }}>
          <div className="h-full rounded-full transition-all" style={{ width: `${tabPct}%`, background: "var(--color-success)" }} suppressHydrationWarning />
        </div>
      </div>

      {/* İçindekiler */}
      <TableOfContents tab={active} isRead={isRead} toggle={toggle} onJump={jumpTo} />

      {/* Content */}
      {active === "ozet" && <MasterOzet />}
      {active === "k1"   && <Katman1 />}
      {active === "k2"   && <Katman2 />}
      {active === "k3"   && <Katman3 />}
      {active === "k4"   && <Katman4 />}
      {active === "k5"   && <Katman5 />}
    </div>
  );
}

"use client";

import { SESSION_LABELS, TAG_LABELS, labelOf } from "@/lib/labels";
import { useEffect, useEffectEvent, useState } from "react";
import Link from "next/link";
import type { GoStatusAtEntry } from "@prisma/client";
import { ZonedTime } from "@/components/zoned-time";
import { MISTAKE_TAGS } from "@/lib/journal/tags";
import { formatUsd } from "@/lib/money";
import { confirmReview, linkReview, type ReviewInput, type ReviewResult } from "./actions";

export type ReviewCard = {
  key: string;
  positionIds: string[];
  instrument: string;
  direction: string;
  session: string | null;
  quarters: string[];
  /** ISO */
  entryTime: string;
  entryPrice: number;
  exitPrice: number;
  netPnl: number;
  plan: GoStatusAtEntry;
  match: { id: string; setupType: string | null; result: string } | null;
};

const SETUPS = [
  { key: "1", value: "REVERSAL", label: "Reversal" },
  { key: "2", value: "CONTINUATION", label: "Continuation" },
  { key: "3", value: "EXPANSION", label: "Expansion" },
  { key: "4", value: "RETRACEMENT", label: "Retracement" },
  { key: "5", value: "CUSTOM", label: "Diğer" },
] as const;
const PLAN = [
  { key: "e", value: "YES", label: "Uydum" },
  { key: "k", value: "PARTIAL", label: "Kısmen" },
  { key: "h", value: "NO", label: "Uymadım" },
] as const;
/** On the keyboard in the order of the tags; `e`, `k`, `h` and `n` are taken. */
const TAG_KEYS = "asdfgjlqwrtyuopzxc";

const PLAN_LABEL: Record<GoStatusAtEntry, string> = {
  GO: "Hazırlık: GO",
  NO_GO_BUT_ENTERED: "Hazırlık NO-GO diyordu",
  WAIT_BUT_ENTERED: "Hazırlık GO dememişti",
  NO_CHECKLIST: "Girişten önce hazırlık yok",
};

type Choice = { setupType?: ReviewInput["setupType"]; planFollowed?: ReviewInput["planFollowed"]; mistakes: string[] };
const EMPTY: Choice = { mistakes: [] };

function Option({ on, onClick, hint, children, color = "var(--color-accent)" }: {
  on: boolean; onClick: () => void; hint: string; children: React.ReactNode; color?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      className="px-2.5 py-1.5 rounded-lg border text-xs transition-colors"
      style={{
        background: on ? color : "var(--color-bg-surface)",
        borderColor: on ? color : "var(--color-bg-border)",
        color: on ? "#fff" : "var(--color-text-secondary)",
      }}
    >
      {children} <kbd className="ml-1 opacity-60 hidden md:inline">{hint}</kbd>
    </button>
  );
}

export function ReviewQueue({ cards, total }: { cards: ReviewCard[]; total: number }) {
  // Handled cards are hidden at once; the server list catches up after revalidation.
  const [handled, setHandled] = useState<ReadonlySet<string>>(new Set());
  const [choice, setChoice] = useState<Choice>(EMPTY);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(0);

  const id = (c: ReviewCard) => c.positionIds.join();
  const card = cards.find((c) => !handled.has(id(c)));
  const skippedOrSavedHere = cards.filter((c) => handled.has(id(c))).length;
  const left = total - skippedOrSavedHere;
  const ready = choice.setupType && choice.planFollowed;

  function next(c: ReviewCard) {
    setHandled((h) => new Set(h).add(id(c)));
    setChoice(EMPTY);
    setError(null);
  }

  async function run(c: ReviewCard, action: () => Promise<ReviewResult>) {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      const res = await action();
      if (!res.ok) return setError(res.error);
      setSaved((n) => n + 1);
      next(c);
    } catch {
      setError("Kaydedilemedi. Tekrar dene.");
    } finally {
      setSaving(false);
    }
  }

  function save() {
    if (!card || !choice.setupType || !choice.planFollowed) return;
    const { setupType, planFollowed, mistakes } = choice;
    void run(card, () => confirmReview({ positionIds: card.positionIds, setupType, planFollowed, mistakes }));
  }
  const toggle = (tag: string) =>
    setChoice((c) => ({ ...c, mistakes: c.mistakes.includes(tag) ? c.mistakes.filter((t) => t !== tag) : [...c.mistakes, tag] }));

  const onKey = useEffectEvent((e: KeyboardEvent) => {
    if (!card || saving || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (e.target instanceof HTMLElement && e.target.closest("input, textarea, select, a")) return;
    const key = e.key.toLowerCase();
    const setup = SETUPS.find((s) => s.key === key);
    const plan = PLAN.find((p) => p.key === key);
    const tag = MISTAKE_TAGS[TAG_KEYS.indexOf(key)];
    if (setup) setChoice((c) => ({ ...c, setupType: setup.value }));
    else if (plan) setChoice((c) => ({ ...c, planFollowed: plan.value }));
    else if (key === "enter") save();
    else if (key === "n") next(card);
    else if (key.length === 1 && tag) toggle(tag);
    else return;
    e.preventDefault();
  });
  useEffect(() => {
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!card) {
    return (
      <div className="rounded-xl border py-16 text-center space-y-2" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
        <p className="text-sm" style={{ color: "var(--color-text-primary)" }}>
          {saved > 0 ? `${saved} kart günlüğe yazıldı. ` : ""}{left > 0 ? "Bu listenin sonuna geldin." : "İnceleme bekleyen işlem yok."}
        </p>
        {left > 0
          ? <a href="" className="text-xs" style={{ color: "var(--color-accent)" }}>Kalanları getir</a>
          : <Link href="/journal" className="text-xs" style={{ color: "var(--color-accent)" }}>Günlüğe dön</Link>}
      </div>
    );
  }

  return (
    <div className="rounded-xl border p-5 space-y-5" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-lg font-bold" style={{ color: "var(--color-text-primary)" }}>
            {card.instrument}{" "}
            <span style={{ color: card.direction === "LONG" ? "var(--color-long)" : "var(--color-short)" }}>{card.direction}</span>
          </p>
          <p className="text-xs mt-1" style={{ color: "var(--color-text-secondary)" }}>
            <ZonedTime at={card.entryTime} pattern="dd.MM HH:mm" />
            {card.session && ` · ${labelOf(SESSION_LABELS, card.session)} ${card.quarters.join(", ")}`}
            {card.positionIds.length > 1 && ` · ${card.positionIds.length} işlem birlikte`}
          </p>
          <p className="text-xs mt-1 font-mono" style={{ color: "var(--color-text-muted)" }}>
            {Number(card.entryPrice.toPrecision(7))} → {Number(card.exitPrice.toPrecision(7))}
          </p>
        </div>
        <div className="text-right">
          <p className="text-lg font-bold" style={{ color: card.netPnl >= 0 ? "var(--color-success)" : "var(--color-danger)" }}>
            {formatUsd(card.netPnl, { signed: true })}
          </p>
          <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>{left} kart kaldı</p>
        </div>
      </div>

      <p className="text-xs" style={{ color: card.plan === "GO" ? "var(--color-success)" : "var(--color-warning)" }}>{PLAN_LABEL[card.plan]}</p>

      {card.match && (
        <div className="rounded-lg border p-3 flex items-center justify-between gap-3 text-xs" style={{ borderColor: "var(--color-accent)", color: "var(--color-text-secondary)" }}>
          <span>Aynı gün, yön ve enstrümanda günlük kaydın var ({card.match.setupType}, {card.match.result}). Aynı işlem mi?</span>
          <button type="button" disabled={saving} onClick={() => run(card, () => linkReview(card.positionIds, card.match!.id))} className="font-medium flex-shrink-0" style={{ color: "var(--color-accent)" }}>
            Evet, bağla
          </button>
        </div>
      )}

      <fieldset className="space-y-2">
        <legend className="step-label">Setup</legend>
        <div className="flex flex-wrap gap-1.5">
          {SETUPS.map((s) => (
            <Option key={s.value} hint={s.key} on={choice.setupType === s.value} onClick={() => setChoice((c) => ({ ...c, setupType: s.value }))}>{s.label}</Option>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="step-label">Plana uydun mu?</legend>
        <div className="flex flex-wrap gap-1.5">
          {PLAN.map((p) => (
            <Option key={p.value} hint={p.key.toUpperCase()} on={choice.planFollowed === p.value} onClick={() => setChoice((c) => ({ ...c, planFollowed: p.value }))}>{p.label}</Option>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-2">
        <legend className="step-label">Hata (varsa)</legend>
        <div className="flex flex-wrap gap-1.5">
          {MISTAKE_TAGS.map((t, i) => (
            <Option key={t} hint={TAG_KEYS[i].toUpperCase()} color="var(--color-danger)" on={choice.mistakes.includes(t)} onClick={() => toggle(t)}>{labelOf(TAG_LABELS, t)}</Option>
          ))}
        </div>
      </fieldset>

      {error && <p role="alert" className="text-xs" style={{ color: "var(--color-danger)" }}>{error}</p>}
      <div className="flex justify-end gap-3">
        <button type="button" onClick={() => next(card)} disabled={saving} className="text-xs px-3 py-2" style={{ color: "var(--color-text-muted)" }}>
          Şimdilik geç <kbd className="opacity-60 hidden md:inline">N</kbd>
        </button>
        <button type="button" onClick={save} disabled={!ready || saving} className="text-xs font-medium px-4 py-2 rounded-lg disabled:opacity-50" style={{ background: "var(--color-accent-strong)", color: "#fff" }}>
          {saving ? "Kaydediliyor…" : "Günlüğe yaz"} <kbd className="opacity-60 hidden md:inline">Enter</kbd>
        </button>
      </div>
    </div>
  );
}

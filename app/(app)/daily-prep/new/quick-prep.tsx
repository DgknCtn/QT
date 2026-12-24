"use client";

import { planRewardToRisk, type GoContext } from "@/lib/prep/go-rules";
import type { CalendarEventItem } from "./actions";
import { Step1Market } from "./steps/step1-market";
import { BiasPicker } from "./steps/step2-narrative";
import { Step3Calendar } from "./steps/step3-calendar";
import { Step10GoNoGo } from "./steps/step10-gonogo";
import type { PrepFormData } from "./types";

type Props = {
  data: PrepFormData;
  update: (p: Partial<PrepFormData>) => void;
  onApplyCarryOver?: () => void;
  calendarEvents: CalendarEventItem[];
  goContext: GoContext;
  onSave: () => void;
  saving: boolean;
};

const PLAN_FIELDS = [
  { key: "entryPrice", label: "Giriş" },
  { key: "stopPrice", label: "Stop" },
  { key: "tp1", label: "TP1" },
  { key: "riskPercent", label: "Risk %" },
] as const;

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border px-4 py-3" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
      <h3 className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>{title}</h3>
      {children}
    </section>
  );
}

/** The fields the GO rules need, on one screen. The same form as the ten steps. */
export function QuickPrep({ data, update, onApplyCarryOver, calendarEvents, goContext, onSave, saving }: Props) {
  const { entry } = data;
  const noEntry = entry.entryModel === "NO_ENTRY";
  const rr = planRewardToRisk(data);
  const updateEntry = (partial: Partial<PrepFormData["entry"]>) => update({ entry: { ...entry, ...partial } });

  return (
    <div className="space-y-2">
      <Section title="Market ve seans">
        <Step1Market data={data} update={update} onApplyCarryOver={onApplyCarryOver} />
      </Section>
      <Section title="Bias">
        <div className="pt-3"><BiasPicker data={data} update={update} /></div>
      </Section>
      <Section title="Haber">
        <Step3Calendar data={data} update={update} calendarEvents={calendarEvents} />
      </Section>
      <Section title="İşlem planı">
        <label className="flex items-center gap-2 pt-3 text-xs" style={{ color: "var(--color-text-secondary)" }}>
          <input type="checkbox" checked={noEntry} onChange={(e) => updateEntry({ entryModel: e.target.checked ? "NO_ENTRY" : "" })} />
          Bugün giriş planlamıyorum
        </label>
        {!noEntry && (
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3 pt-3">
            {PLAN_FIELDS.map((f) => (
              <label key={f.key} className="block">
                <span className="step-label">{f.label}</span>
                <input type="number" step="any" min="0" inputMode="decimal" value={entry[f.key]} onChange={(e) => updateEntry({ [f.key]: e.target.value })} className="field-input w-full" />
              </label>
            ))}
            <label className="block">
              <span className="step-label">Giriş saati (ET)</span>
              <input type="time" value={entry.plannedEntryTime} onChange={(e) => updateEntry({ plannedEntryTime: e.target.value })} className="field-input w-full" />
            </label>
          </div>
        )}
        {!noEntry && typeof rr === "number" && (
          <p className="text-xs pt-2" style={{ color: "var(--color-text-muted)" }}>TP1&apos;e kazanç/risk: {rr.toFixed(2)}</p>
        )}
      </Section>
      <Section title="Karar">
        <Step10GoNoGo compact goContext={goContext} data={data} update={update} onSave={onSave} saving={saving} />
      </Section>
    </div>
  );
}

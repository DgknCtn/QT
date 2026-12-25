"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveConcept } from "./actions";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

type Concept = {
  id: string;
  title: string;
  category: string;
  definition: string | null;
  whyItMatters: string | null;
  whenToUse: string | null;
  whenNotToUse: string | null;
  requiredConditions: string | null;
  commonMistakes: string | null;
};

const CATEGORIES = [
  "QT_BASICS", "TRUE_OPENS", "SSMT_CORRELATION",
  "CONFIRMATION", "DFR", "BIAS_NARRATIVE", "RISK_EXECUTION",
];


export function ConceptForm({ concept }: { concept?: Concept }) {
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  const inputCls = "field-input";
  const labelCls = "step-label";
  const areaCls = "field-input";

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const form = new FormData(formRef.current!);
    startTransition(async () => {
      try {
        const id = await saveConcept(form);
        router.push(`/knowledge/${id}`);
      } catch {
        setError("Failed to save. Please try again.");
      }
    });
  }

  return (
    <div className="space-y-4">
      <Link href="/knowledge" className="inline-flex items-center gap-1.5 text-xs hover:underline" style={{ color: "var(--color-text-muted)" }}>
        <ArrowLeft size={12} /> Back to Knowledge Base
      </Link>

      <div className="rounded-xl border p-5" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
        <h2 className="text-sm font-semibold mb-4" style={{ color: "var(--color-text-primary)" }}>
          {concept ? "Edit Concept" : "New Concept Card"}
        </h2>

        <form ref={formRef} onSubmit={handleSubmit} className="space-y-4">
          {concept && <input type="hidden" name="id" value={concept.id} />}

          <div className="grid grid-cols-2 gap-3">
            <div className="col-span-2">
              <label className="block"><span className={labelCls}>Title *</span>
              <input type="text" name="title" defaultValue={concept?.title ?? ""} required placeholder="e.g. True Open, Silver Bullet, DFR" className={inputCls} /></label>
            </div>
            <div>
              <label className="block"><span className={labelCls}>Category *</span>
              <select name="category" defaultValue={concept?.category ?? "QT_BASICS"} required className={inputCls}>
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c.replace(/_/g, " ")}</option>
                ))}
              </select></label>
            </div>
          </div>

          <div>
            <label className="block"><span className={labelCls}>Definition</span>
            <textarea name="definition" defaultValue={concept?.definition ?? ""} rows={3} placeholder="What is it? One clear paragraph." className={areaCls} style={{ resize: "vertical" }} /></label>
          </div>

          <div>
            <label className="block"><span className={labelCls}>Why It Matters</span>
            <textarea name="whyItMatters" defaultValue={concept?.whyItMatters ?? ""} rows={2} placeholder="Why does a QT trader care about this?" className={areaCls} style={{ resize: "vertical" }} /></label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block"><span className={labelCls}>When to Use</span>
              <textarea name="whenToUse" defaultValue={concept?.whenToUse ?? ""} rows={3} className={areaCls} style={{ resize: "vertical" }} /></label>
            </div>
            <div>
              <label className="block"><span className={labelCls}>When NOT to Use</span>
              <textarea name="whenNotToUse" defaultValue={concept?.whenNotToUse ?? ""} rows={3} className={areaCls} style={{ resize: "vertical" }} /></label>
            </div>
          </div>

          <div>
            <label className="block"><span className={labelCls}>Required Conditions</span>
            <textarea name="requiredConditions" defaultValue={concept?.requiredConditions ?? ""} rows={2} placeholder="What must be true before applying this concept?" className={areaCls} style={{ resize: "vertical" }} /></label>
          </div>

          <div>
            <label className="block"><span className={labelCls}>Common Mistakes</span>
            <textarea name="commonMistakes" defaultValue={concept?.commonMistakes ?? ""} rows={2} placeholder="What do most people get wrong?" className={areaCls} style={{ resize: "vertical" }} /></label>
          </div>

          {error && <p className="text-xs" style={{ color: "var(--color-danger)" }}>{error}</p>}

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={pending}
              className="flex-1 py-2 rounded-lg text-sm font-medium"
              style={{ background: "var(--color-accent-strong)", color: "#fff", opacity: pending ? 0.6 : 1 }}
            >
              {pending ? "Kaydediliyor…" : concept ? "Update Concept" : "Save Concept"}
            </button>
            <Link
              href={concept ? `/knowledge/${concept.id}` : "/knowledge"}
              className="px-4 py-2 rounded-lg text-sm text-center"
              style={{ background: "var(--color-bg-surface)", color: "var(--color-text-secondary)" }}
            >
              Cancel
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

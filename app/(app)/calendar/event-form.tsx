"use client";

import { Modal } from "@/components/ui-kit/modal";
import { useRef, useState, useTransition } from "react";
import { toast } from "sonner";
import { toZonedInput } from "@/lib/time/format";
import { MARKET_TIME_ZONE, tradingDayKey } from "@/lib/time/trading-day";
import { saveEvent } from "./actions";
import { X } from "lucide-react";

type Event = {
  id: string;
  dateTime: Date;
  currency: string;
  eventName: string;
  impact: string;
  userRiskTag: string | null;
  noTradeBeforeMinutes: number | null;
  noTradeAfterMinutes: number | null;
  notes: string | null;
};

export function EventForm({
  editEvent,
  onClose,
}: {
  editEvent?: Event | null;
  onClose: () => void;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");

  // Always ET, like the calendar itself, so saving unchanged keeps the instant.
  const { date: defaultDate, time: defaultTime } = editEvent
    ? toZonedInput(editEvent.dateTime, MARKET_TIME_ZONE)
    : { date: tradingDayKey(new Date()), time: "08:30" };

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const form = new FormData(formRef.current!);
    startTransition(async () => {
      try {
        await saveEvent(form);
        toast.success(editEvent ? "Etkinlik güncellendi" : "Etkinlik eklendi");
        onClose();
      } catch {
        setError("Failed to save event. Please try again.");
        toast.error("Etkinlik kaydedilemedi");
      }
    });
  }

  const inputCls = "field-input";
  const labelCls = "step-label";

  return (
    <Modal title={editEvent ? "Edit Event" : "Add News Event"} onClose={onClose}>
        <form ref={formRef} onSubmit={handleSubmit} className="space-y-3">
          {editEvent && <input type="hidden" name="id" value={editEvent.id} />}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block"><span className={labelCls}>Date</span>
              <input type="date" name="date" defaultValue={defaultDate} required className={inputCls} /></label>
            </div>
            <div>
              <label className="block"><span className={labelCls}>Time (ET)</span>
              <input type="time" name="time" defaultValue={defaultTime} required className={inputCls} /></label>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block"><span className={labelCls}>Currency</span>
              <input type="text" name="currency" defaultValue={editEvent?.currency ?? "USD"} placeholder="USD" maxLength={5} required className={inputCls} /></label>
            </div>
            <div>
              <label className="block"><span className={labelCls}>Impact</span>
              <select name="impact" defaultValue={editEvent?.impact ?? "HIGH"} className={inputCls}>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select></label>
            </div>
          </div>

          <div>
            <label className="block"><span className={labelCls}>Event Name</span>
            <input type="text" name="eventName" defaultValue={editEvent?.eventName ?? ""} placeholder="e.g. CPI, NFP, FOMC" required className={inputCls} /></label>
          </div>

          <div>
            <label className="block"><span className={labelCls}>Risk Tag</span>
            <select name="userRiskTag" defaultValue={editEvent?.userRiskTag ?? ""} className={inputCls}>
              <option value="">— none —</option>
              <option value="IGNORE">IGNORE</option>
              <option value="WATCH">WATCH</option>
              <option value="HIGH_RISK">HIGH RISK</option>
              <option value="NO_TRADE_WINDOW">NO TRADE WINDOW</option>
              <option value="DATA_HIGH_LOW_RELEVANT">DATA HIGH/LOW RELEVANT</option>
            </select></label>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block"><span className={labelCls}>No-trade before (min)</span>
              <input type="number" inputMode="decimal" name="noTradeBefore" defaultValue={editEvent?.noTradeBeforeMinutes ?? ""} min="0" max="120" className={inputCls} /></label>
            </div>
            <div>
              <label className="block"><span className={labelCls}>No-trade after (min)</span>
              <input type="number" inputMode="decimal" name="noTradeAfter" defaultValue={editEvent?.noTradeAfterMinutes ?? ""} min="0" max="120" className={inputCls} /></label>
            </div>
          </div>

          <div>
            <label className="block"><span className={labelCls}>Notes</span>
            <textarea name="notes" defaultValue={editEvent?.notes ?? ""} rows={2} className={inputCls} style={{ resize: "vertical" }} /></label>
          </div>

          {error && <p className="text-xs" style={{ color: "var(--color-danger)" }}>{error}</p>}

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={pending}
              className="flex-1 py-2 rounded-lg text-sm font-medium"
              style={{ background: "var(--color-accent-strong)", color: "#fff", opacity: pending ? 0.6 : 1 }}
            >
              {pending ? "Saving…" : editEvent ? "Update" : "Add Event"}
            </button>
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg text-sm"
              style={{ background: "var(--color-bg-surface)", color: "var(--color-text-secondary)" }}
            >
              Cancel
            </button>
          </div>
        </form>
    </Modal>
  );
}

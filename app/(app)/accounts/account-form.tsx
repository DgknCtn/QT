"use client";

import { tradingDayKey } from "@/lib/time/trading-day";
import { useRef, useTransition } from "react";
import { useRouter } from "next/navigation";
import { saveAccount } from "./actions";
import type { FundedAccount } from "@prisma/client";

const STATUSES = ["ACTIVE", "PASSED", "FAILED", "REVIEW"] as const;

interface Props {
  account?: FundedAccount | null;
  brokerAccounts: { source: string; account: string }[];
}

export function AccountForm({ account, brokerAccounts }: Props) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const form = new FormData(formRef.current!);
    startTransition(async () => {
      await saveAccount(account?.id ?? null, form);
      router.push("/accounts");
    });
  }

  const field = "rounded-lg border px-3 py-2 text-sm w-full focus:outline-none focus:ring-1";
  const fs = { background: "var(--color-bg-surface)", borderColor: "var(--color-bg-border)", color: "var(--color-text-primary)" };
  const label = (t: string) => (
    <label className="block text-xs font-medium mb-1" style={{ color: "var(--color-text-muted)" }}>{t}</label>
  );

  // defaults for new account
  const starting = account?.startingBalance ?? 10000;

  return (
    <form ref={formRef} onSubmit={handleSubmit} className="space-y-5">
      {/* Row 1 */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          {label("Firma Adı")}
          <input name="firmName" defaultValue={account?.firmName ?? "BEM Funding"} required className={field} style={fs} />
        </div>
        <div>
          {label("Phase")}
          <select name="phase" defaultValue={account?.phase ?? 1} className={field} style={fs}>
            <option value={1}>Phase 1</option>
            <option value={2}>Phase 2</option>
            <option value={3}>Funded</option>
          </select>
        </div>
      </div>

      {/* Row 2 */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          {label("Hesap ID (opsiyonel)")}
          <input name="accountId" defaultValue={account?.accountId ?? ""} placeholder="BEM-123456" className={field} style={fs} />
        </div>
        <div>
          {label("Durum")}
          <select name="status" defaultValue={account?.status ?? "ACTIVE"} className={field} style={fs}>
            {STATUSES.map((s) => <option key={s} value={s}>{s}</option>)}
          </select>
        </div>
      </div>

      {/* Row 3 — Balances */}
      <p className="text-xs font-semibold uppercase tracking-wide pt-1" style={{ color: "var(--color-text-muted)" }}>Bakiye & Kurallar</p>
      <div className="grid grid-cols-2 gap-4">
        <div>
          {label("Başlangıç Bakiyesi ($)")}
          <input name="startingBalance" type="number" inputMode="decimal" step="0.01" defaultValue={account?.startingBalance ?? 10000} required className={field} style={fs} />
        </div>
        <div>
          {label("Güncel Equity ($)")}
          <input name="currentEquity" type="number" inputMode="decimal" step="0.01" defaultValue={account?.currentEquity ?? starting} required className={field} style={fs} />
        </div>
      </div>

      {/* Row 4 — Limits */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          {label("Bu fazın kâr hedefi ($)")}
          <input name="profitTarget" type="number" inputMode="decimal" step="0.01" defaultValue={account?.profitTarget ?? 900} required className={field} style={fs} placeholder="900" />
        </div>
        <div>
          {label("Max Günlük Kayıp ($)")}
          <input name="maxDailyLoss" type="number" inputMode="decimal" step="0.01" defaultValue={account?.maxDailyLoss ?? 450} required className={field} style={fs} placeholder="450" />
        </div>
        <div>
          {label("Max Toplam Kayıp ($)")}
          <input name="maxTotalLoss" type="number" inputMode="decimal" step="0.01" defaultValue={account?.maxTotalLoss ?? 900} required className={field} style={fs} placeholder="900" />
        </div>
      </div>

      <p className="text-xs font-semibold uppercase tracking-wide pt-1" style={{ color: "var(--color-text-muted)" }}>Firma kuralları</p>
      <div className="grid grid-cols-2 gap-4">
        <div>
          {label("Drawdown türü")}
          <select name="drawdownMode" defaultValue={account?.drawdownMode ?? "STATIC"} className={field} style={fs}>
            <option value="STATIC">Sabit: başlangıç bakiyesinden</option>
            <option value="TRAILING">Trailing: en yüksek equity&apos;den</option>
            <option value="EOD">Gün sonu: en yüksek kapanıştan</option>
          </select>
        </div>
        <div>
          {label("Günlük limit tabanı")}
          <select name="dailyLossBase" defaultValue={account?.dailyLossBase ?? "DAY_START"} className={field} style={fs}>
            <option value="DAY_START">Günün başlangıcı</option>
            <option value="DAY_HIGH">Günün en yükseği</option>
          </select>
        </div>
        <div>
          {label("Minimum işlem günü (varsa)")}
          <input name="minTradingDays" type="number" inputMode="decimal" min="0" step="1" defaultValue={account?.minTradingDays ?? ""} className={field} style={fs} />
        </div>
        <div>
          {label("Consistency: en iyi gün en fazla kârın %'si (varsa)")}
          <input name="consistencyPct" type="number" inputMode="decimal" min="1" max="100" step="0.1" defaultValue={account?.consistencyPct ?? ""} className={field} style={fs} />
        </div>
        <div>
          {label("Phase 2 kâr hedefi ($)")}
          <input name="phase2ProfitTarget" type="number" inputMode="decimal" min="0" step="0.01" defaultValue={account?.phase2ProfitTarget ?? ""} className={field} style={fs} />
        </div>
        <label className="flex items-center gap-2 text-xs self-end pb-2" style={{ color: "var(--color-text-secondary)" }}>
          <input name="drawdownLocksAtStart" type="checkbox" defaultChecked={account?.drawdownLocksAtStart ?? false} />
          Drawdown tabanı başlangıç bakiyesinde durur
        </label>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div>
          {label("Borsa hesabı (otomatik equity)")}
          <select name="broker" defaultValue={account?.brokerAccount ? `${account.brokerSource}|${account.brokerAccount}` : ""} className={field} style={fs}>
            <option value="">Bağlı değil, elle gireceğim</option>
            {brokerAccounts.map((b) => (
              <option key={`${b.source}|${b.account}`} value={`${b.source}|${b.account}`}>{b.source} · {b.account}</option>
            ))}
          </select>
        </div>
        <div>
          {label("Faz başlangıcı (Phase 2 ve sonrası)")}
          <input name="phaseStartedAt" type="date" defaultValue={account?.phaseStartedAt ? tradingDayKey(account.phaseStartedAt) : ""} className={field} style={fs} />
        </div>
        <div>
          {label("Faz başlangıç bakiyesi ($)")}
          <input name="phase2StartBalance" type="number" inputMode="decimal" step="0.01" defaultValue={account?.phase2StartBalance ?? ""} className={field} style={fs} />
        </div>
      </div>

      {/* Row 5 — Dates */}
      <div className="grid grid-cols-2 gap-4">
        <div>
          {label("Başlangıç Tarihi")}
          <input
            name="startDate"
            type="date"
            defaultValue={account?.startDate ? account.startDate.toISOString().slice(0, 10) : new Date().toISOString().slice(0, 10)}
            required
            className={field}
            style={fs}
          />
        </div>
        <div>
          {label("Bitiş Tarihi (opsiyonel)")}
          <input
            name="endDate"
            type="date"
            defaultValue={account?.endDate ? account.endDate.toISOString().slice(0, 10) : ""}
            className={field}
            style={fs}
          />
        </div>
      </div>

      {/* Notes */}
      <div>
        {label("Notlar")}
        <textarea name="notes" rows={2} defaultValue={account?.notes ?? ""} placeholder="Hesap hakkında notlar…" className={`${field} resize-none`} style={fs} />
      </div>

      {/* Actions */}
      <div className="flex gap-3 justify-end pt-1">
        <button
          type="button"
          onClick={() => router.back()}
          className="px-4 py-2 rounded-lg text-sm"
          style={{ background: "var(--color-bg-surface)", color: "var(--color-text-secondary)", border: "1px solid var(--color-bg-border)" }}
        >
          İptal
        </button>
        <button
          type="submit"
          disabled={pending}
          className="px-5 py-2 rounded-lg text-sm font-medium disabled:opacity-50"
          style={{ background: "var(--color-accent)", color: "#fff" }}
        >
          {pending ? "Kaydediliyor…" : account ? "Güncelle" : "Hesap Oluştur"}
        </button>
      </div>
    </form>
  );
}

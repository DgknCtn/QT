"use client";

import { ACCOUNT_STATUS_LABELS, labelOf } from "@/lib/labels";
import { ConfirmButton } from "@/components/ui-kit/confirm-button";
import { tint } from "@/lib/tint";
import Link from "next/link";
import { TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Trophy } from "lucide-react";
import { deleteAccount, advancePhase } from "./actions";
import type { DrawdownMode } from "@prisma/client";
import type { LoadedFundedAccount } from "@/lib/funded/load-accounts";
import { formatPercent, formatUsd } from "@/lib/money";
import { ProgressBar } from "@/components/ui-kit/progress-bar";

const DRAWDOWN_LABELS: Record<DrawdownMode, string> = { STATIC: "sabit", TRAILING: "trailing", EOD: "gün sonu" };

interface Props {
  account: LoadedFundedAccount;
}

export function AccountCard({ account }: Props) {

  const { state } = account;
  const { profit } = state;
  const profitPct = (profit / account.base) * 100;

  const STATUS_COLORS: Record<string, string> = {
    ACTIVE: "var(--color-success)", PASSED: "var(--color-accent)", FAILED: "var(--color-danger)", REVIEW: "var(--color-warning)",
  };
  const statusColor = STATUS_COLORS[account.status] ?? "var(--color-text-muted)";

  // Warn at 70% of daily limit, 70% of total drawdown limit
  const dailyUsedPct = account.maxDailyLoss > 0 ? state.dayLoss / account.maxDailyLoss : 0;
  const totalUsedPct = account.maxTotalLoss > 0 ? state.drawdownUsed / account.maxTotalLoss : 0;
  const isWarning     = dailyUsedPct >= 0.7 || totalUsedPct >= 0.7;
  const isAtRisk      = dailyUsedPct >= 0.9 || totalUsedPct >= 0.9;

  return (
    <div
      className="rounded-xl border p-5 space-y-4 relative overflow-hidden"
      style={{
        background: "var(--color-bg-elevated)",
        borderColor: isAtRisk ? "var(--color-danger)" : isWarning ? "var(--color-risk-warning)" : "var(--color-bg-border)",
        boxShadow: isAtRisk ? "0 0 0 1px #ef4444" : isWarning ? "0 0 0 1px var(--color-risk-warning)" : undefined,
      }}
    >
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <div className="flex items-center gap-2 mb-0.5">
            <span className="inline-flex px-2 py-0.5 rounded text-xs font-bold" style={{ background: tint(statusColor, 13), color: statusColor }}>
              {labelOf(ACCOUNT_STATUS_LABELS, account.status)}
            </span>
            <span className="text-xs font-medium" style={{ color: "var(--color-text-muted)" }}>
              Faz {account.phase}
            </span>
            {account.accountId && (
              <span className="text-xs font-mono" style={{ color: "var(--color-text-muted)" }}>#{account.accountId}</span>
            )}
          </div>
          <h2 className="text-lg font-bold" style={{ color: "var(--color-text-primary)" }}>{account.firmName}</h2>
        </div>
        <div className="text-right">
          <p className="text-2xl font-mono font-bold" style={{ color: "var(--color-text-primary)" }}>
            ${state.equity.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
          </p>
          <p className="text-sm flex items-center justify-end gap-1 mt-0.5" style={{ color: profit >= 0 ? "var(--color-success)" : "var(--color-danger)" }}>
            {profit >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
            {formatUsd(profit, { signed: true })} ({formatPercent(profitPct, { decimals: 2, signed: true })})
          </p>
        </div>
      </div>

      {/* Phase stepper */}
      <div className="flex items-center gap-1 text-xs">
        {[
          { label: "Faz 1", step: 1 },
          { label: "Faz 2", step: 2 },
          { label: "Funded",  step: 3 },
        ].map(({ label, step }, i) => {
          const done   = account.phase > step;
          const active = account.phase === step;
          return (
            <div key={step} className="flex items-center gap-1">
              {i > 0 && <div className="w-6 h-px" style={{ background: done ? "var(--color-success)" : "var(--color-bg-border)" }} />}
              <div className="flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium"
                style={{
                  background: done ? "rgba(52,201,126,0.15)" : active ? "rgba(99,102,241,0.15)" : "var(--color-bg-surface)",
                  color: done ? "var(--color-success)" : active ? "var(--color-accent)" : "var(--color-text-muted)",
                  border: `1px solid ${done ? "var(--color-success)" : active ? "var(--color-accent)" : "var(--color-bg-border)"}`,
                }}>
                {done && "✓ "}{label}
              </div>
            </div>
          );
        })}
      </div>

      {/* Risk meters */}
      <div className="space-y-3">
        {account.phase < 3 && (
          <div>
            <div className="flex justify-between text-xs mb-1" style={{ color: "var(--color-text-muted)" }}>
              <span>Faz {account.phase} hedefi</span>
              <span style={{ color: profit >= account.profitTarget ? "var(--color-success)" : "var(--color-text-secondary)" }}>
                {formatUsd(profit, { decimals: 0, signed: true })} / {formatUsd(account.profitTarget, { decimals: 0 })}
              </span>
            </div>
            <ProgressBar value={Math.max(profit, 0)} max={account.profitTarget} color="var(--color-success)" />
            <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>
              {account.minTradingDays != null && `İşlem günü ${state.tradingDays}/${account.minTradingDays}`}
              {account.minTradingDays != null && account.consistencyPct != null && " · "}
              {account.consistencyPct != null && `En iyi gün kârın ${state.bestDayPct == null ? "—" : `%${state.bestDayPct.toFixed(0)}`} kadarı, sınır %${account.consistencyPct}`}
            </p>
          </div>
        )}

        {/* Daily Loss */}
        <div>
          <div className="flex justify-between text-xs mb-1" style={{ color: "var(--color-text-muted)" }}>
            <span>Bugünkü kayıp</span>
            <span style={{ color: state.dayLoss >= account.maxDailyLoss * 0.8 ? "var(--color-danger)" : "var(--color-text-secondary)" }}>
              {formatUsd(state.dayLoss, { decimals: 0 })} / {formatUsd(account.maxDailyLoss, { decimals: 0 })} limitten
            </span>
          </div>
          <ProgressBar value={state.dayLoss} max={account.maxDailyLoss} color="var(--color-warning)" danger />
        </div>

        {/* Max Drawdown */}
        <div>
          <div className="flex justify-between text-xs mb-1" style={{ color: "var(--color-text-muted)" }}>
            <span>Drawdown ({DRAWDOWN_LABELS[account.drawdownMode]})</span>
            <span style={{ color: totalUsedPct >= 0.8 ? "var(--color-danger)" : "var(--color-text-secondary)" }}>
              {account.maxTotalLoss > 0 ? `Taban ${formatUsd(state.floor, { decimals: 0 })}, kalan ${formatUsd(state.drawdownLeft, { decimals: 0 })}` : "limit yok"}
            </span>
          </div>
          <ProgressBar value={state.drawdownUsed} max={account.maxTotalLoss} color="var(--color-warning)" danger />
        </div>
        <p className="text-xs" style={{ color: account.needsPhaseStart ? "var(--color-warning)" : "var(--color-text-muted)" }}>
          {account.needsPhaseStart
            ? "Otomatik equity için Düzenle'den bu fazın başlangıç tarihini gir."
            : account.automatic
              ? `Equity borsadan hesaplanıyor${account.approximate ? " (yaklaşık)" : ""}, kapanan işlemlere göre.${account.unknownResults > 0 ? ` ${account.unknownResults} işlemin sonucu bilinmiyor.` : ""}`
              : "Equity elle giriliyor."}
        </p>
      </div>

      {state.breach && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium" style={{ background: "rgba(239,68,68,0.12)", color: "var(--color-danger)" }}>
          <AlertTriangle size={14} />
          {state.breach === "TOTAL" ? "Toplam drawdown limiti aşıldı." : "Günlük kayıp limiti aşıldı."}
        </div>
      )}

      {/* Warning */}
      {isAtRisk && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium" style={{ background: "#ef444420", color: "var(--color-danger)" }}>
          <AlertTriangle size={14} />
          Limit sınırına çok yakın (%90) — bugün işlem yapma!
        </div>
      )}
      {!isAtRisk && isWarning && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium" style={{ background: "color-mix(in srgb, var(--color-risk-warning) 15%, transparent)", color: "var(--color-risk-warning)" }}>
          <AlertTriangle size={14} />
          Risk limitinin %70&apos;ine ulaşıldı — dikkatli ol.
        </div>
      )}
      {account.phase === 3 && (
        <div className="flex items-center gap-2 px-3 py-2 rounded-lg text-xs font-medium" style={{ background: "rgba(234,179,8,0.15)", color: "var(--color-warning)" }}>
          <Trophy size={14} />
          Tebrikler! Funded hesabına geçtin.
        </div>
      )}
      {account.phase === 1 && state.passed && account.phase2ProfitTarget == null && (
        <Link href={`/accounts/${account.id}/edit`} className="block text-center text-xs" style={{ color: "var(--color-accent)" }}>
          Phase 1 tamam. Geçmek için Phase 2 hedefini gir →
        </Link>
      )}
      {account.phase === 1 && state.passed && account.phase2ProfitTarget != null && (
        <form action={advancePhase.bind(null, account.id)}>
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors"
            style={{ background: "rgba(52,201,126,0.2)", color: "var(--color-success)", border: "1px solid #34c97e" }}
          >
            <CheckCircle size={14} />
            Phase 2&apos;ye Geç
          </button>
        </form>
      )}
      {account.phase === 2 && state.passed && (
        <form action={advancePhase.bind(null, account.id)}>
          <button
            type="submit"
            className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg text-xs font-semibold transition-colors"
            style={{ background: "rgba(234,179,8,0.2)", color: "var(--color-warning)", border: "1px solid #eab308" }}
          >
            <Trophy size={14} />
            Funded ol!
          </button>
        </form>
      )}

      {/* Actions */}
      <div className="flex gap-2 pt-1">
        <Link
          href={`/accounts/${account.id}`}
          className="flex-1 flex items-center justify-center py-1.5 rounded-lg text-xs font-medium"
          style={{ background: "var(--color-accent-strong)", color: "#fff" }}
        >
          Detay ve equity kayıtları
        </Link>
        <Link
          href={`/accounts/${account.id}/edit`}
          className="flex items-center px-3 py-1.5 rounded-lg text-xs"
          style={{ background: "var(--color-bg-surface)", color: "var(--color-text-secondary)", border: "1px solid var(--color-bg-border)" }}
        >
          Düzenle
        </Link>
        <ConfirmButton
          question="Bu hesap silinsin mi?"
          detail="Tüm equity kayıtları da silinir."
          onConfirm={() => deleteAccount(account.id)}
          className="px-3 py-1.5 rounded-lg text-xs disabled:opacity-50"
          style={{ background: "var(--color-bg-surface)", color: "var(--color-danger)", border: "1px solid var(--color-bg-border)" }}
        >
          Sil
        </ConfirmButton>
      </div>
    </div>
  );
}

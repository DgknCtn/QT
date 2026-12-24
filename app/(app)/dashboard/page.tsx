import { nextStep, type NextStep } from "@/lib/dashboard/next-step";
import { loadReviewQueue } from "@/lib/journal/load-review-queue";
import { ZonedTime } from "@/components/zoned-time";
import { MARKET_TIME_ZONE, zonedParts } from "@/lib/time/trading-day";
import { formatInZone, tradingDateColumn } from "@/lib/time/format";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { economicEventScope } from "@/lib/economic-events";
import Link from "next/link";
import { tradingDayRange } from "@/lib/time/trading-day";
import {
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  Ban,
} from "lucide-react";
import { MarketClockPanel } from "@/components/market-clock/market-clock-panel";
import { GoNoGoBadge } from "@/components/ui-kit/badge";
import { RiskGuardPanel } from "@/components/risk/risk-guard-panel";
import { loadGuard } from "@/lib/risk/load-guard";
import { formatUsd } from "@/lib/money";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  const now = new Date();
  const zone: string = user?.user_metadata?.timezone ?? MARKET_TIME_ZONE;
  const greeting = getGreeting(zonedParts(now, zone).h);

  // Gun siniri piyasa gunune (ET) gore. `startOfDay` sunucunun saat dilimini
  // kullaniyordu: sunucu UTC'de, kullanici UTC+3'te, piyasa ET'de oldugu icin
  // ayni islem uc farkli "bugun"e dusebiliyordu.
  const { start: todayStart, end: todayEnd } = tradingDayRange(now);
  // `@db.Date` columns hold a calendar day, not a moment inside that range.
  const todayColumn = tradingDateColumn(now);

  const [
    todayPrep,
    manualTrades,
    todayEvents,
    guard,
    waiting,
  ] = user
    ? await Promise.all([
        prisma.dailyPrep.findFirst({
          where: { userId: user.id, date: todayColumn },
          orderBy: { createdAt: "desc" },
        }).catch(() => null),
        // Entries tied to a position are already in the exchange figure.
        prisma.trade.findMany({
          where: { userId: user.id, date: todayColumn, brokerTrades: { none: {} }, result: { notIn: ["NO_TRADE", "MISSED"] } },
          select: { pnlCurrency: true },
        }).catch(() => []),
        prisma.economicEvent.findMany({
          where: { ...economicEventScope(user.id), dateTime: { gte: todayStart, lte: todayEnd } },
          orderBy: { dateTime: "asc" },
        }).catch(() => []),
        loadGuard(user.id, now),
        loadReviewQueue(user.id, { now }).then((q) => q.length, () => 0),
      ])
    : [null, [], [], null, 0];

  const manualPnl = manualTrades.reduce((s, t) => s + (t.pnlCurrency ?? 0), 0);
  const step = guard && nextStep({
    guardStatus: guard.status,
    prep: todayPrep && { id: todayPrep.id, decision: todayPrep.goNoGoStatus },
    waiting,
  });

  const highRiskEvents = todayEvents.filter((e) => ["HIGH_RISK", "NO_TRADE_WINDOW"].includes(e.userRiskTag ?? "") || e.impact === "HIGH");

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {step && <NextStepCard step={step} />}
      {guard && <RiskGuardPanel {...guard} />}

      {/* Header */}
      <div>
        <p className="text-xs mb-0.5" style={{ color: "var(--color-text-muted)" }}>
          {formatInZone(now, zone, "EEEE, MMMM d, yyyy")}
        </p>
        <h2 className="text-xl font-semibold" style={{ color: "var(--color-text-primary)" }}>
          {greeting}, {user?.user_metadata?.name || user?.email?.split("@")[0] || "Trader"}
        </h2>
      </div>

      {/* High-risk news banner */}
      {highRiskEvents.length > 0 && (
        <div
          className="rounded-xl border px-4 py-3 flex items-start gap-3"
          style={{ background: "rgba(239,68,68,0.08)", borderColor: "rgba(239,68,68,0.3)" }}
        >
          <Ban size={16} className="mt-0.5 flex-shrink-0" style={{ color: "var(--color-danger)" }} />
          <div>
            <p className="text-xs font-semibold mb-1" style={{ color: "var(--color-danger)" }}>
              High-risk events today — review no-trade windows
            </p>
            <div className="flex flex-wrap gap-2">
              {highRiskEvents.map((ev) => (
                <span key={ev.id} className="text-xs" style={{ color: "var(--color-text-secondary)" }}>
                  <ZonedTime at={ev.dateTime} /> · {ev.currency} {ev.eventName}
                </span>
              ))}
            </div>
          </div>
          <Link href="/calendar" className="ml-auto flex-shrink-0 text-xs" style={{ color: "var(--color-accent)" }}>View →</Link>
        </div>
      )}

      {/* Row 1: Today's Prep · Today's Bias · Today's Events · Today's P&L */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {/* Today's Prep */}
        <div className="rounded-xl p-4 border" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
          <p className="text-xs mb-2 uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>Today&apos;s Prep</p>
          <p className="text-2xl font-bold mb-1" style={{ color: "var(--color-text-primary)" }}>
            {todayPrep ? (todayPrep.goNoGoStatus ?? "—") : "—"}
          </p>
          <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>
            {todayPrep ? (todayPrep.htfBias ?? "No bias") : <Link href="/daily-prep/new" style={{ color: "var(--color-accent)" }}>Hazırlığa başla →</Link>}
          </p>
        </div>

        {/* Today's Bias */}
        <div className="rounded-xl p-4 border" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>Today&apos;s Bias</p>
            <TrendingUp size={14} style={{ color: "var(--color-text-muted)" }} />
          </div>
          {todayPrep ? (
            <>
              <p className="text-2xl font-bold mb-1" style={{ color: todayPrep.htfBias === "LONG" ? "var(--color-long)" : todayPrep.htfBias === "SHORT" ? "var(--color-short)" : "var(--color-text-muted)" }}>
                {todayPrep.htfBias ?? "NEUTRAL"}
              </p>
              <p className="text-xs mb-2" style={{ color: "var(--color-text-muted)" }}>
                {todayPrep.triad?.replace(/_/g, " ")} · {todayPrep.session?.replace(/_/g, " ")}
              </p>
              <div className="pt-2 border-t" style={{ borderColor: "var(--color-bg-border)" }}>
                <GoNoGoBadge status={todayPrep.goNoGoStatus} />
              </div>
            </>
          ) : (
            <>
              <p className="text-2xl font-bold mb-1" style={{ color: "var(--color-text-muted)" }}>—</p>
              <Link href="/daily-prep/new" className="text-xs" style={{ color: "var(--color-accent)" }}>Bias&apos;ı yaz →</Link>
            </>
          )}
        </div>

        {/* Today's Events */}
        <div className="rounded-xl p-4 border" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
          <div className="flex items-center justify-between mb-2">
            <p className="text-xs uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>Today&apos;s Events</p>
            <AlertTriangle size={14} style={{ color: "var(--color-text-muted)" }} />
          </div>
          {todayEvents.length === 0 ? (
            <div className="space-y-1">
              <p className="text-sm font-medium" style={{ color: "var(--color-text-muted)" }}>No events</p>
              <Link href="/calendar" className="text-xs" style={{ color: "var(--color-accent)" }}>Add →</Link>
            </div>
          ) : (
            <div className="space-y-1.5">
              {todayEvents.slice(0, 3).map((ev) => {
                const isRisky = ["HIGH_RISK", "NO_TRADE_WINDOW"].includes(ev.userRiskTag ?? "") || ev.impact === "HIGH";
                return (
                  <div key={ev.id} className="flex items-center gap-2">
                    <span className="text-xs font-mono w-16 flex-shrink-0" style={{ color: "var(--color-text-muted)" }}>
                      <ZonedTime at={ev.dateTime} />
                    </span>
                    {isRisky && <Ban size={10} style={{ color: "var(--color-danger)" }} />}
                    <span className="text-xs truncate" style={{ color: isRisky ? "var(--color-danger)" : "var(--color-text-secondary)" }}>
                      {ev.currency} {ev.eventName}
                    </span>
                  </div>
                );
              })}
              {todayEvents.length > 3 && (
                <Link href="/calendar" className="text-xs" style={{ color: "var(--color-accent)" }}>
                  +{todayEvents.length - 3} more →
                </Link>
              )}
            </div>
          )}
        </div>

        {/* Today's P&L */}
        <div className="rounded-xl p-4 border" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
          <p className="text-xs mb-1 uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>Bugünkü P&amp;L</p>
          {guard && guard.status !== "ERROR" && guard.state.todayCount > 0 ? (
            <>
              <p className="text-2xl font-bold" style={{ color: pnlColor(guard.state.todayPnl) }}>
                {formatUsd(guard.state.todayPnl, { signed: true })}
              </p>
              <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>Borsa · {guard.state.todayCount} işlem</p>
            </>
          ) : (
            <>
              <p className="text-2xl font-bold" style={{ color: "var(--color-text-muted)" }}>—</p>
              {guard?.status === "ERROR"
                ? <p className="text-xs" style={{ color: "var(--color-warning)" }}>Borsa verisi alınamadı</p>
                : guard?.status === "STALE"
                  ? <Link href="/trade-log" className="text-xs" style={{ color: "var(--color-accent)" }}>CSV yükle →</Link>
                  : <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>Borsadan gelen işlem yok</p>}
            </>
          )}
          {manualTrades.length > 0 && (
            <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>
              Manuel: {formatUsd(manualPnl, { signed: true })} · {manualTrades.length} işlem
            </p>
          )}
        </div>
      </div>

      {/* Market Clock Panel */}
      <MarketClockPanel />
    </div>
  );
}

function pnlColor(n: number) {
  return n > 0 ? "var(--color-success)" : n < 0 ? "var(--color-danger)" : "var(--color-text-primary)";
}

function NextStepCard({ step }: { step: NextStep }) {
  const body = (
    <>
      <span>
        <span className="block text-xs" style={{ color: "var(--color-text-muted)" }}>Şimdi ne yapmalıyım?</span>
        <span className="block text-lg font-semibold mt-0.5" style={{ color: "var(--color-text-primary)" }}>{step.title}</span>
        <span className="block text-xs mt-0.5" style={{ color: "var(--color-text-secondary)" }}>{step.detail}</span>
      </span>
      {step.href && <ArrowRight size={18} aria-hidden="true" style={{ color: "var(--color-accent)" }} />}
    </>
  );
  const className = "flex items-center justify-between gap-3 rounded-xl border px-5 py-4";
  const style = { background: "var(--color-bg-elevated)", borderColor: "var(--color-accent)" };
  return step.href
    ? <Link href={step.href} className={className} style={style}>{body}</Link>
    : <div className={className} style={style}>{body}</div>;
}

function getGreeting(h: number) {
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}


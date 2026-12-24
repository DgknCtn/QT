import { tint } from "@/lib/tint";
import { BrokerWeek } from "./broker-week";
import { CommitmentNote } from "@/components/commitment-note";
import { lastCommitment } from "@/lib/journal/last-commitment";
import { isTakenTrade, journalStats, rCoverage } from "@/lib/journal/stats";
import { addDaysToColumn, dayColumnKey, formatDay, tradingDateColumn, weekStartColumn } from "@/lib/time/format";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { tr } from "date-fns/locale";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ReviewForm } from "./review-form";
import { formatUsd } from "@/lib/money";

const GRADE_COLORS: Record<string, string> = {
  A_PLUS: "var(--color-success)", B: "var(--color-accent)", C: "var(--color-warning)", RULE_BREAK: "var(--color-danger)", UNREVIEWED: "var(--color-text-muted)",
};
const RESULT_COLORS: Record<string, string> = {
  WIN: "var(--color-success)", LOSS: "var(--color-danger)", BE: "var(--color-warning)", PARTIAL: "var(--color-accent)",
};
const RATING_COLORS: Record<number, string> = {
  1: "var(--color-danger)", 2: "var(--color-risk-warning)", 3: "var(--color-warning)", 4: "var(--color-success)", 5: "var(--color-success)",
};

export default async function WeeklyReviewPage({
  searchParams,
}: {
  searchParams: Promise<{ w?: string }>;
}) {
  const sp = await searchParams;
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const weekOffset = parseInt(sp.w ?? "0", 10);
  const thisWeek   = weekStartColumn(tradingDateColumn(new Date()));
  const weekStart  = addDaysToColumn(thisWeek, -7 * weekOffset);
  const weekEnd    = addDaysToColumn(weekStart, 6);
  const weekStartStr = dayColumnKey(weekStart);

  const [trades, existing, pastReviews, commitment] = await Promise.all([
    prisma.trade.findMany({
      where: {
        userId: user.id,
        date: { gte: weekStart, lte: weekEnd },
      },
      include: { tags: { include: { tag: true } } },
      orderBy: { date: "asc" },
    }),
    prisma.weeklyReview.findUnique({
      where: { userId_weekStart: { userId: user.id, weekStart } },
    }),
    prisma.weeklyReview.findMany({
      where: { userId: user.id, weekStart: { lt: weekStart } },
      orderBy: { weekStart: "desc" },
      take: 10,
    }),
    lastCommitment(user.id, weekStart),
  ]);

  const taken = trades.filter(isTakenTrade);
  const stats = journalStats(trades);
  const { totalR: netR, netPnl } = stats;
  const gradeCounts: Record<string, number> = {};
  taken.forEach((t) => {
    if (t.processGrade) gradeCounts[t.processGrade] = (gradeCounts[t.processGrade] ?? 0) + 1;
  });

  // ── Auto-generated insights ──
  const rTrades = taken.filter((t) => t.rResult != null);
  const bestTrade = rTrades.length ? rTrades.reduce((a, b) => ((b.rResult ?? 0) > (a.rResult ?? 0) ? b : a)) : null;
  const worstTrade = rTrades.length ? rTrades.reduce((a, b) => ((b.rResult ?? 0) < (a.rResult ?? 0) ? b : a)) : null;
  const mistakeFreq: Record<string, number> = {};
  trades.forEach((t) =>
    t.tags.filter((tt) => tt.tag.category === "MISTAKE").forEach((tt) => {
      mistakeFreq[tt.tag.name] = (mistakeFreq[tt.tag.name] ?? 0) + 1;
    })
  );
  const topMistake = Object.entries(mistakeFreq).sort((a, b) => b[1] - a[1])[0] ?? null;
  const followedCount = taken.filter((t) => t.planFollowed === "YES").length;
  const adherencePct = taken.length ? Math.round((followedCount / taken.length) * 100) : null;
  const hasInsights = trades.length > 0;

  const isCurrentWeek = weekOffset === 0;
  const prevLink = `/weekly-review?w=${weekOffset + 1}`;
  const nextLink = `/weekly-review?w=${Math.max(weekOffset - 1, 0)}`;

  return (
    <div className="p-6 max-w-6xl space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>Haftalık Review</h1>
          <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>
            {formatDay(weekStart, "d MMM", { locale: tr })} – {formatDay(weekEnd, "d MMM yyyy", { locale: tr })}
            {isCurrentWeek && <span className="ml-2 px-1.5 py-0.5 rounded text-xs" style={{ background: tint("var(--color-accent)", 8), color: "var(--color-accent)" }}>Bu hafta</span>}
          </p>
        </div>
        <div className="flex items-center gap-1">
          <Link href={prevLink} aria-label="Önceki hafta"
            className="p-2 rounded-lg border transition-colors"
            style={{ borderColor: "var(--color-bg-border)", color: "var(--color-text-muted)", background: "var(--color-bg-elevated)" }}>
            <ChevronLeft size={14} />
          </Link>
          <Link href={nextLink} aria-label="Sonraki hafta"
            className="p-2 rounded-lg border transition-colors"
            style={{
              borderColor: "var(--color-bg-border)",
              color: isCurrentWeek ? "var(--color-bg-border)" : "var(--color-text-muted)",
              background: "var(--color-bg-elevated)",
              pointerEvents: isCurrentWeek ? "none" : undefined,
            }}>
            <ChevronRight size={14} />
          </Link>
        </div>
      </div>

      {commitment && <CommitmentNote text={commitment} />}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Left: trade stats */}
        <div className="space-y-4">
          {/* Stat cards */}
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Trade",    value: stats.count },
              { label: "Win Rate", value: stats.winRate != null ? `${stats.winRate}%` : "—" },
              { label: "Net R",    value: `${netR >= 0 ? "+" : ""}${netR.toFixed(2)}R`, hint: rCoverage(stats) },
            ].map(({ label, value, hint }: { label: string; value: string | number; hint?: string }) => (
              <div key={label} title={hint} className="rounded-xl border p-3 text-center" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
                <p className="text-xs mb-0.5" style={{ color: "var(--color-text-muted)" }}>{label}</p>
                <p className="text-lg font-bold" style={{ color: "var(--color-text-primary)" }}>{value}</p>
              </div>
            ))}
          </div>

          {/* Net P&L */}
          {netPnl !== 0 && (
            <div className="rounded-xl border p-3 text-center" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
              <p className="text-xs mb-0.5" style={{ color: "var(--color-text-muted)" }}>Net P&L</p>
              <p className="text-2xl font-black" style={{ color: netPnl >= 0 ? "var(--color-success)" : "var(--color-danger)" }}>
                {formatUsd(netPnl, { decimals: 0, signed: true })}
              </p>
            </div>
          )}

          <BrokerWeek userId={user.id} weekStart={weekStart} weekEnd={weekEnd} />

          {/* Grade breakdown */}
          {Object.keys(gradeCounts).length > 0 && (
            <div className="rounded-xl border p-4 space-y-2" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>Process Grade</p>
              {Object.entries(gradeCounts).map(([grade, count]) => (
                <div key={grade} className="flex items-center gap-2">
                  <span className="text-xs font-bold w-20" style={{ color: GRADE_COLORS[grade] ?? "var(--color-text-muted)" }}>
                    {grade.replace("_", "+")}
                  </span>
                  <div className="flex-1 h-1.5 rounded-full overflow-hidden" style={{ background: "var(--color-bg-border)" }}>
                    <div className="h-full rounded-full" style={{ width: `${(count / taken.length) * 100}%`, background: GRADE_COLORS[grade] ?? "var(--color-text-muted)" }} />
                  </div>
                  <span className="text-xs w-4 text-right" style={{ color: "var(--color-text-muted)" }}>{count}</span>
                </div>
              ))}
            </div>
          )}

          {/* Auto insights */}
          {hasInsights && (
            <div className="rounded-xl border p-4 space-y-2" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
              <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>Otomatik Özet</p>
              <ul className="space-y-1.5 text-xs" style={{ color: "var(--color-text-secondary)" }}>
                {bestTrade && (
                  <li>🏆 En iyi: <span style={{ color: "var(--color-text-primary)" }}>{bestTrade.instrument} {bestTrade.setupType?.replace(/_/g, " ")}</span> <span style={{ color: "var(--color-success)" }}>+{(bestTrade.rResult ?? 0).toFixed(1)}R</span></li>
                )}
                {worstTrade && (worstTrade.rResult ?? 0) < 0 && (
                  <li>⚠️ En kötü: <span style={{ color: "var(--color-text-primary)" }}>{worstTrade.instrument} {worstTrade.setupType?.replace(/_/g, " ")}</span> <span style={{ color: "var(--color-danger)" }}>{(worstTrade.rResult ?? 0).toFixed(1)}R</span></li>
                )}
                {topMistake && (
                  <li>🔁 En çok tekrar eden hata: <span style={{ color: "var(--color-danger)" }}>{topMistake[0]}</span> ({topMistake[1]}x)</li>
                )}
                {adherencePct != null && (
                  <li>📋 Plana uyum: <span style={{ color: adherencePct >= 70 ? "var(--color-success)" : "var(--color-warning)" }}>{adherencePct}%</span> ({followedCount}/{taken.length} trade)</li>
                )}
              </ul>
            </div>
          )}

          {/* Trade list */}
          {trades.length > 0 ? (
            <div className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--color-bg-border)" }}>
              <div className="px-4 py-2.5 border-b" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
                <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>Trade Listesi</p>
              </div>
              <div className="divide-y" style={{ borderColor: "var(--color-bg-border)" }}>
                {trades.map((t) => {
                  const mistakeCount = t.tags.filter((tt) => tt.tag.category === "MISTAKE").length;
                  return (
                    <Link key={t.id} href={`/journal/${t.id}`}
                      className="flex items-center justify-between px-4 py-2.5 hover:opacity-80 transition-opacity"
                      style={{ background: "var(--color-bg-surface)" }}>
                      <div className="flex items-center gap-2">
                        <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>
                          {formatDay(t.date, "EEE dd", { locale: tr })}
                        </span>
                        <span className="text-xs font-bold"
                          style={{ color: t.direction === "LONG" ? "var(--color-success)" : "var(--color-danger)" }}>
                          {t.direction?.slice(0, 1)}
                        </span>
                        <span className="text-sm font-medium" style={{ color: "var(--color-text-primary)" }}>{t.instrument}</span>
                        {mistakeCount > 0 && (
                          <span className="text-xs px-1 rounded" style={{ background: "rgba(239,68,68,0.12)", color: "var(--color-danger)" }}>
                            {mistakeCount} hata
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        {t.processGrade && (
                          <span className="text-xs font-bold" style={{ color: GRADE_COLORS[t.processGrade] ?? "var(--color-text-muted)" }}>
                            {t.processGrade.replace("_", "+")}
                          </span>
                        )}
                        {t.rResult != null && (
                          <span className="text-xs font-mono" style={{ color: t.rResult >= 0 ? "var(--color-success)" : "var(--color-danger)" }}>
                            {t.rResult >= 0 ? "+" : ""}{t.rResult.toFixed(1)}R
                          </span>
                        )}
                        {t.result && (
                          <span className="text-xs px-1.5 py-0.5 rounded font-bold"
                            style={{ background: tint(RESULT_COLORS[t.result] ?? "var(--color-text-muted)", 13), color: RESULT_COLORS[t.result] ?? "var(--color-text-muted)" }}>
                            {t.result}
                          </span>
                        )}
                      </div>
                    </Link>
                  );
                })}
              </div>
            </div>
          ) : (
            <div className="rounded-xl border flex items-center justify-center py-10"
              style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
              <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Bu haftaya ait trade kaydı yok</p>
            </div>
          )}
        </div>

        {/* Right: reflection form */}
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold" style={{ color: "var(--color-text-primary)" }}>Yansıma & Notlar</h2>
            {existing && (
              <span className="text-xs px-2 py-0.5 rounded" style={{ background: "rgba(52,201,126,0.1)", color: "var(--color-success)" }}>
                Kaydedilmiş review var
              </span>
            )}
          </div>
          <ReviewForm weekStart={weekStartStr} existing={existing} />
        </div>
      </div>

      {/* Past reviews list */}
      {pastReviews.length > 0 && (
        <div className="space-y-3">
          <h2 className="text-sm font-semibold" style={{ color: "var(--color-text-muted)" }}>Geçmiş Reviewlar</h2>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {pastReviews.map((r) => {
              const wStart = new Date(r.weekStart);
              const wEnd   = addDaysToColumn(wStart, 6);
              const offset = Math.round((thisWeek.getTime() - wStart.getTime()) / (7 * 24 * 60 * 60 * 1000));
              return (
                <Link key={r.id} href={`/weekly-review?w=${offset}`}
                  className="rounded-xl border p-4 space-y-2 block transition-opacity hover:opacity-80"
                  style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold" style={{ color: "var(--color-text-primary)" }}>
                      {formatDay(wStart, "d MMM", { locale: tr })} – {formatDay(wEnd, "d MMM", { locale: tr })}
                    </p>
                    {r.overallRating && (
                      <span className="text-sm font-black" style={{ color: RATING_COLORS[r.overallRating] }}>
                        {r.overallRating}/5
                      </span>
                    )}
                  </div>
                  {r.wentWell && (
                    <p className="text-xs line-clamp-2" style={{ color: "var(--color-text-muted)" }}>
                      ✓ {r.wentWell}
                    </p>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

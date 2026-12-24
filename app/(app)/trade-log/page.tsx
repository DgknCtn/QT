import { formatUsd } from "@/lib/money";
import { ApproxMark } from "@/components/broker-log/approx-mark";
import { ImportHistory } from "@/components/broker-log/import-history";
import { tradingDayKey } from "@/lib/time/trading-day";
import { formatDay } from "@/lib/time/format";
import { createClient } from "@/lib/supabase/server";
import { prisma } from "@/lib/prisma";
import { ClipboardList, ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { ImportUploader } from "./import-uploader";
import { TradeRow } from "./trade-row";
import { DEDICATED_SOURCES, BROKER_SOURCES } from "@/lib/broker/sources";

const PAGE_SIZE = 100;

export default async function TradeLogPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, parseInt(sp.page ?? "1", 10) || 1);

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  // Kendi sayfası olan borsalar (Binance, OKX) buraya karıştırılmaz: yüzlerce
  // kripto round-trip'i vadeli işlem istatistiklerini boğar ve iki tarafın da
  // kazanma oranı anlamsızlaşır.
  const where = { userId: user.id, source: { notIn: DEDICATED_SOURCES } };

  // Aggregate stats over ALL trades (cheap, indexed) — independent of pagination.
  const [totalCount, agg, winCount, decidedCount, approxCount, trades, dedicatedCounts] = await Promise.all([
    prisma.brokerTrade.count({ where }),
    prisma.brokerTrade.aggregate({ where, _sum: { netPnl: true } }),
    prisma.brokerTrade.count({ where: { ...where, netPnl: { gt: 0 } } }),
    prisma.brokerTrade.count({ where: { ...where, netPnl: { not: null } } }),
    prisma.brokerTrade.count({ where: { ...where, costDataIncomplete: true } }),
    prisma.brokerTrade.findMany({
      where,
      orderBy: { entryTime: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.brokerTrade.groupBy({
      by: ["source"],
      where: { userId: user.id, source: { in: DEDICATED_SOURCES } },
      _count: { _all: true },
    }),
  ]);

  const totalNet = agg._sum.netPnl ?? 0;
  const winRate = decidedCount > 0 ? Math.round((winCount / decidedCount) * 100) : null;
  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));

  const groups = new Map<string, typeof trades>();
  for (const t of trades) {
    const key = tradingDayKey(t.entryTime);
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(t);
  }

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>Trade Log</h1>
          <p className="text-sm mt-0.5" style={{ color: "var(--color-text-muted)" }}>
            {totalCount} trade · {winRate != null ? `${winRate}% win rate` : "—"} ·{" "}
            <span style={{ color: totalNet >= 0 ? "var(--color-success)" : "var(--color-danger)" }}>
              {formatUsd(totalNet, { signed: true })}
            </span>
            {approxCount > 0 && <ApproxMark count={approxCount} />}
          </p>
          {dedicatedCounts.length > 0 && (
            <p className="text-xs mt-1" style={{ color: "var(--color-text-muted)" }}>
              Ayrıca{" "}
              {dedicatedCounts.map((c, i) => {
                const info = BROKER_SOURCES[c.source as keyof typeof BROKER_SOURCES];
                return (
                  <span key={c.source}>
                    {i > 0 && ", "}
                    <Link href={info.href ?? "#"} className="underline" style={{ color: "var(--color-accent)" }}>
                      {c._count._all} {info.label}
                    </Link>
                  </span>
                );
              })}{" "}
              pozisyonu ayrı sayfada.
            </p>
          )}
        </div>
        <ImportUploader />
      </div>

      <ImportHistory userId={user.id} sources={["TRADOVATE"]} />

      {trades.length === 0 ? (
        <div
          className="rounded-xl border flex flex-col items-center justify-center py-20 gap-3"
          style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}
        >
          <ClipboardList size={32} style={{ color: "var(--color-text-muted)" }} />
          <p className="text-sm" style={{ color: "var(--color-text-muted)" }}>Henüz trade içe aktarılmadı</p>
        </div>
      ) : (
        <div className="space-y-4">
          {[...groups.entries()].map(([day, dayTrades]) => {
            const dayNet = dayTrades.reduce((s, t) => s + (t.netPnl ?? 0), 0);
            return (
              <div key={day} className="rounded-xl border overflow-hidden" style={{ borderColor: "var(--color-bg-border)" }}>
                <div className="flex items-center justify-between px-4 py-2" style={{ background: "var(--color-bg-surface)" }}>
                  <span className="text-xs font-medium" style={{ color: "var(--color-text-secondary)" }}>
                    {formatDay(day, "EEEE, d MMMM yyyy")} · {dayTrades.length} trade
                  </span>
                  <span className="text-xs font-mono font-semibold" style={{ color: dayNet >= 0 ? "var(--color-success)" : "var(--color-danger)" }}>
                    {formatUsd(dayNet, { signed: true })}
                  </span>
                </div>
                <table className="w-full text-xs max-md:block [&>tbody]:max-md:block [&>thead]:max-md:hidden">
                  <thead>
                    <tr style={{ color: "var(--color-text-muted)" }}>
                      <th className="text-left px-4 py-2">Saat</th>
                      <th className="text-left px-3 py-2">Sembol</th>
                      <th className="text-left px-3 py-2">Yön</th>
                      <th className="text-right px-3 py-2">Adet</th>
                      <th className="text-right px-3 py-2">Giriş</th>
                      <th className="text-right px-3 py-2">Çıkış</th>
                      <th className="text-right px-3 py-2">Net P&L</th>
                      <th className="px-3 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {dayTrades.map((t) => (
                      <TradeRow key={t.id} trade={t} />
                    ))}
                  </tbody>
                </table>
              </div>
            );
          })}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-center gap-4 pt-2">
          {page > 1 ? (
            <Link href={`/trade-log?page=${page - 1}`} className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border" style={{ borderColor: "var(--color-bg-border)", color: "var(--color-text-secondary)" }}>
              <ArrowLeft size={12} /> Önceki
            </Link>
          ) : <span />}
          <span className="text-xs" style={{ color: "var(--color-text-muted)" }}>{page} / {totalPages}</span>
          {page < totalPages ? (
            <Link href={`/trade-log?page=${page + 1}`} className="flex items-center gap-1 text-xs px-3 py-1.5 rounded-lg border" style={{ borderColor: "var(--color-bg-border)", color: "var(--color-text-secondary)" }}>
              Sonraki <ArrowRight size={12} />
            </Link>
          ) : <span />}
        </div>
      )}
    </div>
  );
}

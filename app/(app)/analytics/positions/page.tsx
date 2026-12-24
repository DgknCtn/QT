import Link from "next/link";
import { redirect } from "next/navigation";
import { TradeRow } from "@/app/(app)/trade-log/trade-row";
import { PERIODS, parsePeriod, periodStartInstant } from "@/lib/analytics-period";
import { describePnl } from "@/lib/broker/edge";
import { BROKER_SOURCES } from "@/lib/broker/sources";
import { QUARTER_ORDER, SESSION_ORDER } from "@/lib/broker/stats";
import { formatDay } from "@/lib/time/format";
import { tradingDayKey } from "@/lib/time/trading-day";
import { formatUsd } from "@/lib/money";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";

const MAX_ROWS = 200;

/** The trades behind one session and quarter cell. */
export default async function CellPositionsPage({
  searchParams,
}: {
  searchParams: Promise<{ session?: string; quarter?: string; source?: string; period?: string }>;
}) {
  const sp = await searchParams;
  const session = SESSION_ORDER.find((s) => s.key === sp.session);
  const quarter = QUARTER_ORDER.find((q) => q === sp.quarter);
  const source = Object.values(BROKER_SOURCES).find((s) => s.source === sp.source);
  const period = parsePeriod(sp.period);
  if (!session || !quarter) redirect("/analytics");

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const since = periodStartInstant(period);
  const trades = await prisma.brokerTrade.findMany({
    where: {
      userId: user.id,
      session: session.key,
      quarter90: quarter,
      ...(source ? { source: source.source } : {}),
      ...(since ? { exitTime: { gte: since } } : {}),
    },
    orderBy: { entryTime: "desc" },
  });
  const stat = describePnl(trades);
  const usd = (n: number | null) => (n == null ? "—" : formatUsd(n, { signed: true }));

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div>
        <Link href={`/analytics?period=${period}${source ? `&source=${source.source}` : ""}`} className="text-xs" style={{ color: "var(--color-accent)" }}>← Analytics</Link>
        <h1 className="text-xl font-bold mt-1" style={{ color: "var(--color-text-primary)" }}>{session.label} {quarter}</h1>
        <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>
          {source?.label ?? "Tüm borsalar"} · {PERIODS.find((p) => p.value === period)?.label}
        </p>
      </div>
      <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
        {stat.count} işlem{stat.small && " (az örnek)"}, net {usd(stat.net)}, medyan {usd(stat.median)}, en kötü {usd(stat.worst)}, en kötü hariç {usd(stat.netWithoutWorst)}
      </p>
      <div className="rounded-xl border overflow-x-auto" style={{ borderColor: "var(--color-bg-border)" }}>
        <table className="w-full text-xs max-md:block [&>tbody]:max-md:block [&>thead]:max-md:hidden">
          <thead>
            <tr style={{ color: "var(--color-text-muted)" }}>
              <th className="text-left px-4 py-2">Gün</th>
              <th className="text-left px-4 py-2">Saat</th>
              <th className="text-left px-3 py-2">Sembol</th>
              <th className="text-left px-3 py-2">Yön</th>
              <th className="text-right px-3 py-2">Adet</th>
              <th className="text-right px-3 py-2">Giriş</th>
              <th className="text-right px-3 py-2">Çıkış</th>
              <th className="text-right px-3 py-2">Net P&amp;L</th>
              <th className="px-3 py-2" />
            </tr>
          </thead>
          <tbody>
            {trades.slice(0, MAX_ROWS).map((t) => (
              <TradeRow key={t.id} trade={t} day={formatDay(tradingDayKey(t.entryTime), "dd.MM.yyyy")} />
            ))}
          </tbody>
        </table>
      </div>
      {trades.length > MAX_ROWS && (
        <p className="text-xs" style={{ color: "var(--color-text-muted)" }}>En yeni {MAX_ROWS} işlem gösteriliyor, özet {trades.length} işlemin hepsinden.</p>
      )}
    </div>
  );
}

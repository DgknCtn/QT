import { prisma } from "@/lib/prisma";
import { formatUsd } from "@/lib/money";
import { buildQuarterCells, SESSION_ORDER } from "@/lib/broker/stats";
import { tradesAfterStop } from "@/lib/risk/violations";
import { dayColumnKey } from "@/lib/time/format";
import { endOfZonedDay, MARKET_TIME_ZONE, startOfZonedDay } from "@/lib/time/trading-day";

/** The week's real positions: where the money came from, and the rules that were broken. */
export async function BrokerWeek({ userId, weekStart, weekEnd }: { userId: string; weekStart: Date; weekEnd: Date }) {
  const [trades, limits] = await Promise.all([
    prisma.brokerTrade.findMany({
      where: {
        userId,
        exitTime: {
          gte: startOfZonedDay(dayColumnKey(weekStart), MARKET_TIME_ZONE),
          lte: endOfZonedDay(dayColumnKey(weekEnd), MARKET_TIME_ZONE),
        },
      },
      select: {
        entryTime: true, exitTime: true, netPnl: true, grossPnl: true, fees: true, fundingFee: true,
        instrument: true, session: true, quarter90: true, costDataIncomplete: true,
      },
    }),
    prisma.user.findUnique({ where: { id: userId }, select: { dailyLossLimitUsd: true, maxConsecutiveLosses: true } }),
  ]);
  if (trades.length === 0) return null;

  const cells = [...buildQuarterCells(trades).cells].sort(([, a], [, b]) => b.net - a.net);
  const best = cells.find(([, c]) => c.net > 0);
  const worst = cells.findLast(([, c]) => c.net < 0);
  const cellName = (key: string) => {
    const [session, quarter] = key.split("|");
    return `${SESSION_ORDER.find((s) => s.key === session)?.label ?? session} ${quarter}`;
  };
  const late = tradesAfterStop(trades, {
    dailyLossLimitUsd: limits?.dailyLossLimitUsd ?? 0,
    maxConsecutiveLosses: limits?.maxConsecutiveLosses ?? 0,
  });
  const lateNet = late.reduce((s, t) => s + (t.netPnl ?? 0), 0);
  const net = trades.reduce((s, t) => s + (t.netPnl ?? 0), 0);
  const usd = (n: number) => formatUsd(n, { signed: true });
  const approx = trades.some((t) => t.costDataIncomplete) ? "~" : "";

  return (
    <div className="rounded-xl border p-4 space-y-2" style={{ background: "var(--color-bg-elevated)", borderColor: "var(--color-bg-border)" }}>
      <p className="text-xs font-semibold uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>
        Borsadan gelen sonuç
      </p>
      <ul className="space-y-1.5 text-xs" style={{ color: "var(--color-text-secondary)" }}>
        <li>{trades.length} pozisyon, net {approx}{usd(net)}</li>
        {best && <li>En iyi zaman: {cellName(best[0])}, {usd(best[1].net)} ({best[1].count} işlem)</li>}
        {worst && <li>En kötü zaman: {cellName(worst[0])}, {usd(worst[1].net)} ({worst[1].count} işlem)</li>}
        <li style={late.length > 0 ? { color: "var(--color-danger)" } : undefined}>
          {late.length > 0
            ? `Kural ihlali: gün bittikten sonra ${late.length} işlem açtın, sonucu ${usd(lateNet)}`
            : "Gün bittikten sonra açılan işlem yok"}
        </li>
      </ul>
    </div>
  );
}

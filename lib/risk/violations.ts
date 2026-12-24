import { tradingDayKey } from "@/lib/time/trading-day";
import { computeGuardState, type GuardLimits, type GuardTrade } from "./guard";

/**
 * Trades opened after the Risk Guard had already ended their day. Once a day is
 * stopped it stays stopped; positions open at that moment do not count.
 */
export function tradesAfterStop<T extends GuardTrade>(trades: readonly T[], limits: GuardLimits): T[] {
  const byDay = new Map<string, T[]>();
  for (const t of trades) {
    const day = tradingDayKey(t.exitTime);
    byDay.set(day, [...(byDay.get(day) ?? []), t]);
  }

  const late: T[] = [];
  for (const day of byDay.values()) {
    const byExit = [...day].sort((a, b) => a.exitTime.getTime() - b.exitTime.getTime());
    const stop = byExit.findIndex(
      (t, i) => computeGuardState(byExit.slice(0, i + 1), limits, t.exitTime).shouldStop
    );
    if (stop === -1) continue;
    late.push(...byExit.filter((t) => t.entryTime >= byExit[stop].exitTime));
  }
  return late.sort((a, b) => a.entryTime.getTime() - b.entryTime.getTime());
}

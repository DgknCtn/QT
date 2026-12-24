import type { DailyLossBase, DrawdownMode } from "@prisma/client";
import { tradingDayKey } from "@/lib/time/trading-day";

export type FundedRules = {
  /** Profit the current phase asks for, in dollars. */
  profitTarget: number;
  /** 0 = no limit. */
  maxDailyLoss: number;
  /** 0 = no limit. */
  maxTotalLoss: number;
  drawdownMode: DrawdownMode;
  /** A moving floor stops once it reaches the starting balance. */
  drawdownLocksAtStart: boolean;
  dailyLossBase: DailyLossBase;
  minTradingDays: number | null;
  /** The best day may be at most this share of the profit. */
  consistencyPct: number | null;
};

export type EquityPoint = { at: Date; equity: number };

/**
 * Where a funded account stands in its current phase. `points` are the equity
 * after each closed trade (or each typed log), oldest first; `base` is the
 * balance the phase started with. Open profit is not known here.
 */
export function evaluateFundedAccount({ rules, base, points, now, todayPnl }: {
  rules: FundedRules;
  base: number;
  points: readonly EquityPoint[];
  now: Date;
  /** Today's result as typed by the user, when equity was logged by hand. */
  todayPnl?: number | null;
}) {
  let equity = base;
  let peak = base;
  let closePeak = base;
  let day: string | null = null;
  let dayStart = base;
  let dayPeak = base;
  let breach: "TOTAL" | "DAILY" | null = null;
  const dayPnl = new Map<string, number>();

  const totalFloor = () => {
    if (rules.drawdownMode === "STATIC") return base - rules.maxTotalLoss;
    const floor = (rules.drawdownMode === "EOD" ? closePeak : peak) - rules.maxTotalLoss;
    return rules.drawdownLocksAtStart ? Math.min(floor, base) : floor;
  };
  const dayTop = () => (rules.dailyLossBase === "DAY_HIGH" ? dayPeak : dayStart);
  const openDay = (key: string) => {
    if (key === day) return;
    closePeak = Math.max(closePeak, equity);
    dayStart = dayPeak = equity;
    day = key;
  };

  for (const p of points) {
    const key = tradingDayKey(p.at);
    openDay(key);
    if (rules.maxTotalLoss > 0 && p.equity <= totalFloor()) breach ??= "TOTAL";
    if (rules.maxDailyLoss > 0 && p.equity <= dayTop() - rules.maxDailyLoss) breach ??= "DAILY";
    equity = p.equity;
    peak = Math.max(peak, equity);
    dayPeak = Math.max(dayPeak, equity);
    dayPnl.set(key, equity - dayStart);
  }
  openDay(tradingDayKey(now));

  const floor = totalFloor();
  const profit = equity - base;
  const dayLoss = todayPnl != null ? Math.max(0, -todayPnl) : Math.max(0, dayTop() - equity);
  const bestDay = Math.max(0, ...dayPnl.values());
  const bestDayPct = profit > 0 ? (bestDay / profit) * 100 : null;
  const consistent = rules.consistencyPct == null || (bestDayPct !== null && bestDayPct <= rules.consistencyPct);

  return {
    equity,
    profit,
    floor,
    drawdownUsed: Math.max(0, floor + rules.maxTotalLoss - equity),
    drawdownLeft: Math.max(0, equity - floor),
    todayPnl: todayPnl ?? equity - dayStart,
    dayLoss,
    dayLeft: Math.max(0, rules.maxDailyLoss - dayLoss),
    tradingDays: dayPnl.size,
    bestDayPct,
    consistent,
    breach,
    passed:
      breach === null &&
      rules.profitTarget > 0 &&
      profit >= rules.profitTarget &&
      dayPnl.size >= (rules.minTradingDays ?? 0) &&
      consistent,
  };
}

export type FundedState = ReturnType<typeof evaluateFundedAccount>;

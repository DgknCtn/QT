import type { QuarterCycle, Session } from "@prisma/client";

/** Below this many trades a figure is a hint, not a pattern. */
export const SMALL_SAMPLE = 20;

export type PnlTrade = { netPnl: number | null; riskUsd?: number | null };

export type PnlStat = {
  /** Trades with a known result. */
  count: number;
  wins: number;
  net: number;
  median: number | null;
  worst: number | null;
  /** The result had the single worst trade not happened; null with fewer than two trades. */
  netWithoutWorst: number | null;
  /** Over the trades whose risk was entered. */
  r: { count: number; average: number } | null;
  small: boolean;
};

/** Trades whose result is unknown are left out, never counted as zero. */
export function describePnl(trades: readonly PnlTrade[]): PnlStat {
  const known = trades.filter((t): t is PnlTrade & { netPnl: number } => t.netPnl != null);
  const sorted = known.map((t) => t.netPnl).sort((a, b) => a - b);
  const net = sorted.reduce((s, v) => s + v, 0);
  const mid = Math.floor(sorted.length / 2);
  const rs = known.flatMap((t) => (t.riskUsd && t.riskUsd > 0 ? [t.netPnl / t.riskUsd] : []));
  return {
    count: sorted.length,
    wins: sorted.filter((v) => v > 0).length,
    net,
    median: sorted.length === 0 ? null : sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2,
    worst: sorted[0] ?? null,
    netWithoutWorst: sorted.length > 1 ? net - sorted[0] : null,
    r: rs.length ? { count: rs.length, average: rs.reduce((s, v) => s + v, 0) / rs.length } : null,
    small: sorted.length < SMALL_SAMPLE,
  };
}

export function breakdown<T extends PnlTrade>(trades: readonly T[], label: (t: T) => string): { label: string; stat: PnlStat }[] {
  const groups = new Map<string, T[]>();
  for (const t of trades) groups.set(label(t), [...(groups.get(label(t)) ?? []), t]);
  return [...groups]
    .map(([name, ts]) => ({ label: name, stat: describePnl(ts) }))
    .filter((g) => g.stat.count > 0)
    .sort((a, b) => b.stat.count - a.stat.count);
}

export type ExperimentTrade = PnlTrade & {
  entryTime: Date;
  exitTime: Date;
  session: Session | null;
  quarter90: QuarterCycle | null;
  instrument: string;
};

/** "No trades in this session and/or quarter", watched over the next `targetCount` trades. */
export type ExperimentRule = {
  session: Session | null;
  quarter90: QuarterCycle | null;
  startedAt: Date;
  targetCount: number;
};

export function measureExperiment(trades: readonly ExperimentTrade[], rule: ExperimentRule) {
  const known = trades
    .filter((t) => t.netPnl != null)
    .sort((a, b) => a.entryTime.getTime() - b.entryTime.getTime());
  const after = known.filter((t) => t.entryTime >= rule.startedAt).slice(0, rule.targetCount);
  const before = known.filter((t) => t.entryTime < rule.startedAt).slice(-rule.targetCount);
  const breaks = (t: ExperimentTrade) =>
    (!rule.session || t.session === rule.session) && (!rule.quarter90 || t.quarter90 === rule.quarter90);
  return {
    done: after.length,
    finished: after.length >= rule.targetCount,
    after: describePnl(after),
    before: describePnl(before),
    broken: describePnl(after.filter(breaks)),
  };
}

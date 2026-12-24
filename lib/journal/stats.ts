/**
 * Journal metrics, single source. Every page showing a win rate, average R or
 * net P&L for hand-logged trades uses this, so two pages cannot disagree.
 *
 * NO_TRADE and MISSED rows are records, not trades: they count towards nothing.
 */

type JournalTrade = { result: string; rResult: number | null; pnlCurrency?: number | null };

export type JournalStats = {
  /** Trades actually taken. */
  count: number;
  wins: number;
  /** Whole percent, or null without trades. */
  winRate: number | null;
  /** Taken trades with an R value; only these are in avgR and totalR. */
  rCount: number;
  avgR: number | null;
  totalR: number;
  netPnl: number;
};

export function isTakenTrade(trade: { result: string }): boolean {
  return trade.result !== "NO_TRADE" && trade.result !== "MISSED";
}

export function journalStats(trades: readonly JournalTrade[]): JournalStats {
  const taken = trades.filter(isTakenTrade);
  const wins = taken.filter((t) => t.result === "WIN").length;
  const rs = taken.flatMap((t) => (t.rResult === null ? [] : [t.rResult]));
  const totalR = rs.reduce((sum, r) => sum + r, 0);
  return {
    count: taken.length,
    wins,
    winRate: taken.length ? Math.round((wins / taken.length) * 100) : null,
    rCount: rs.length,
    avgR: rs.length ? totalR / rs.length : null,
    totalR,
    netPnl: taken.reduce((sum, t) => sum + (t.pnlCurrency ?? 0), 0),
  };
}

/** How many trades the R figures rest on. */
export function rCoverage(stats: JournalStats): string {
  return `${stats.rCount}/${stats.count} işlemde R var`;
}

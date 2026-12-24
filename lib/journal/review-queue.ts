import type { Direction, GoStatusAtEntry, QuarterCycle, Session, TradeResult } from "@prisma/client";
import { dayColumnKey, tradingDateColumn } from "@/lib/time/format";
import { tradingDayKey } from "@/lib/time/trading-day";

/**
 * Turns imported positions into journal drafts for the user to confirm.
 *
 * A draft lives only on screen: nothing reaches the journal, or its statistics,
 * until the user has said which setup it was and whether the plan was kept.
 */

/** Older positions are backlog: shown on request, not counted as waiting. */
export const REVIEW_WINDOW_DAYS = 14;

export function reviewWindowStart(now: Date): Date {
  return new Date(now.getTime() - REVIEW_WINDOW_DAYS * 86_400_000);
}

export type ReviewPosition = {
  id: string;
  source: string;
  instrument: string;
  baseAsset: string | null;
  direction: string;
  quantity: number;
  entryPrice: number;
  exitPrice: number;
  entryTime: Date;
  exitTime: Date;
  session: Session | null;
  quarter90: QuarterCycle | null;
  netPnl: number | null;
  riskUsd: number | null;
};

export type ReviewGroup<T extends ReviewPosition = ReviewPosition> = { key: string; positions: T[] };

/** Crypto is judged per coin, session and direction; futures one by one. */
export function reviewKey(p: ReviewPosition): string {
  if (p.source === "TRADOVATE") return p.id;
  return [tradingDayKey(p.entryTime), p.session, p.baseAsset || p.instrument, p.direction].join("|");
}

export function groupForReview<T extends ReviewPosition>(positions: readonly T[]): ReviewGroup<T>[] {
  const groups = new Map<string, T[]>();
  for (const p of positions) groups.set(reviewKey(p), [...(groups.get(reviewKey(p)) ?? []), p]);
  return [...groups]
    .map(([key, ps]) => ({ key, positions: ps.sort((a, b) => a.entryTime.getTime() - b.entryTime.getTime()) }))
    .sort((a, b) => b.positions[0].entryTime.getTime() - a.positions[0].entryTime.getTime());
}

/** What the journal can take from the exchange. `positions` is one group. */
export function buildDraft(positions: readonly ReviewPosition[]) {
  const first = positions.reduce((a, b) => (b.entryTime < a.entryTime ? b : a));
  const size = positions.reduce((s, p) => s + p.quantity, 0);
  const average = (price: (p: ReviewPosition) => number) =>
    positions.reduce((s, p) => s + price(p) * p.quantity, 0) / size;
  const pnlCurrency = positions.reduce((s, p) => s + (p.netPnl ?? 0), 0);
  const risk = positions.every((p) => (p.riskUsd ?? 0) > 0)
    ? positions.reduce((s, p) => s + p.riskUsd!, 0)
    : null;
  const futures = first.source === "TRADOVATE";
  const result: TradeResult = pnlCurrency > 0 ? "WIN" : pnlCurrency < 0 ? "LOSS" : "BE";
  return {
    date: tradingDateColumn(first.entryTime),
    instrument: futures ? first.instrument : first.baseAsset || first.instrument,
    marketGroup: futures ? ("INDICES" as const) : ("CRYPTO" as const),
    triad: futures ? ("NQ_ES_YM" as const) : ("BTC_ETH_TOTAL3" as const),
    session: first.session ?? ("NY_AM" as const),
    direction: first.direction as Direction,
    entryPrice: average((p) => p.entryPrice),
    exitPrice: average((p) => p.exitPrice),
    pnlCurrency,
    rResult: risk === null ? null : pnlCurrency / risk,
    result,
  };
}

export type PlanCandidate = { id: string; date: Date; createdAt: Date; goNoGoStatus: string | null };

/** The day's plan as it stood at the entry: a prep written afterwards is not a plan. */
export function findPlan(
  positions: readonly ReviewPosition[],
  preps: readonly PlanCandidate[]
): { prepId: string | null; goStatusAtEntry: GoStatusAtEntry } {
  const entry = new Date(Math.min(...positions.map((p) => p.entryTime.getTime())));
  const plan = preps
    .filter((p) => dayColumnKey(p.date) === tradingDayKey(entry) && p.createdAt <= entry)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())[0];
  if (!plan) return { prepId: null, goStatusAtEntry: "NO_CHECKLIST" };
  const goStatusAtEntry =
    plan.goNoGoStatus === "GO" ? "GO" : plan.goNoGoStatus === "NO_GO" ? "NO_GO_BUT_ENTERED" : "WAIT_BUT_ENTERED";
  return { prepId: plan.id, goStatusAtEntry };
}

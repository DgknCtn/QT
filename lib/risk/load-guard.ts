import "server-only";
import { prisma } from "@/lib/prisma";
import { tracked } from "@/lib/data-quality";
import { tradingDayRange } from "@/lib/time/trading-day";
import { computeGuardState, guardStatus, type GuardState, type GuardStatus } from "./guard";

export type Guard = {
  state: GuardState;
  status: GuardStatus;
  /** Last moment known to be covered: by a trade, an import, or the user's word that there was none. */
  coveredUntil: Date | null;
};

/**
 * The user's Risk Guard right now, from real broker results rather than the
 * manual journal. One failed query makes the whole answer ERROR: missing limits
 * must not read as "no limit", nor missing trades as "no trades".
 */
export async function loadGuard(userId: string, now: Date = new Date()): Promise<Guard> {
  const { start, end } = tradingDayRange(now);
  const result = await tracked(
    "risk-guard",
    Promise.all([
      prisma.brokerTrade.findMany({
        where: { userId, exitTime: { gte: start, lte: end } },
        select: { entryTime: true, exitTime: true, netPnl: true },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { dailyLossLimitUsd: true, maxConsecutiveLosses: true, noTradesUntil: true },
      }),
      prisma.brokerTrade.findFirst({
        where: { userId },
        orderBy: { exitTime: "desc" },
        select: { exitTime: true },
      }),
      prisma.importBatch.findFirst({
        where: { userId, coveredUntil: { not: null } },
        orderBy: { coveredUntil: "desc" },
        select: { coveredUntil: true },
      }),
    ]),
    null
  );
  const [trades, limits, last, batch] = result.value ?? [[], null, null, null];

  const state = computeGuardState(
    trades,
    {
      dailyLossLimitUsd: limits?.dailyLossLimitUsd ?? 0,
      maxConsecutiveLosses: limits?.maxConsecutiveLosses ?? 0,
    },
    now
  );
  const known = [last?.exitTime, batch?.coveredUntil, limits?.noTradesUntil].filter((d) => d != null);
  const coveredUntil = known.length > 0 ? new Date(Math.max(...known.map((d) => d.getTime()))) : null;
  return { state, coveredUntil, status: guardStatus(state, { failed: result.status === "error", coveredUntil, now }) };
}

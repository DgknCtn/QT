import "server-only";
import { prisma } from "@/lib/prisma";
import { tracked } from "@/lib/data-quality";
import { tradingDayRange } from "@/lib/time/trading-day";
import { computeGuardState, guardStatus, type GuardState, type GuardStatus } from "./guard";

export type Guard = {
  state: GuardState;
  status: GuardStatus;
  /** Last moment the imported data is known to cover. */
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
    Promise.all([
      prisma.brokerTrade.findMany({
        where: { userId, exitTime: { gte: start, lte: end } },
        select: { entryTime: true, exitTime: true, netPnl: true },
      }),
      prisma.user.findUnique({
        where: { id: userId },
        select: { dailyLossLimitUsd: true, maxConsecutiveLosses: true },
      }),
      prisma.brokerTrade.findFirst({
        where: { userId },
        orderBy: { exitTime: "desc" },
        select: { exitTime: true },
      }),
    ]),
    null
  );
  const [trades, limits, last] = result.value ?? [[], null, null];

  const state = computeGuardState(
    trades,
    {
      dailyLossLimitUsd: limits?.dailyLossLimitUsd ?? 0,
      maxConsecutiveLosses: limits?.maxConsecutiveLosses ?? 0,
    },
    now
  );
  const coveredUntil = last?.exitTime ?? null;
  return { state, coveredUntil, status: guardStatus(state, { failed: result.status === "error", coveredUntil, now }) };
}

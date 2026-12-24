import "server-only";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { groupForReview, reviewWindowStart } from "./review-queue";

export const REVIEW_SELECT = {
  id: true, source: true, instrument: true, baseAsset: true, direction: true, quantity: true,
  entryPrice: true, exitPrice: true, entryTime: true, exitTime: true, session: true, quarter90: true,
  netPnl: true, riskUsd: true,
} satisfies Prisma.BrokerTradeSelect;

/** Positions without a journal entry. One without a P&L cannot be judged yet. */
export async function loadReviewQueue(userId: string, { all = false, now = new Date() } = {}) {
  const positions = await prisma.brokerTrade.findMany({
    where: {
      userId,
      tradeId: null,
      netPnl: { not: null },
      ...(all ? {} : { exitTime: { gte: reviewWindowStart(now) } }),
    },
    orderBy: { entryTime: "desc" },
    select: REVIEW_SELECT,
  });
  return groupForReview(positions);
}

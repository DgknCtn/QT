import "server-only";
import { prisma } from "@/lib/prisma";
import { loadGuard } from "@/lib/risk/load-guard";
import { dayColumnKey } from "@/lib/time/format";
import { tradingDayKey } from "@/lib/time/trading-day";
import type { GoContext } from "./go-rules";

/**
 * The user's own limits for the GO rules, always read on the server.
 *
 * Pass the prep being edited: today's Risk Guard says nothing about another
 * day's plan, nor about a GO that was already given before the day went wrong.
 */
export async function loadGoContext(
  userId: string,
  existing?: { date: Date; goNoGoStatus: string | null }
): Promise<GoContext> {
  const guardApplies =
    !existing ||
    (dayColumnKey(existing.date) === tradingDayKey(new Date()) && existing.goNoGoStatus !== "GO");
  const [user, guard] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { maxRiskPerTrade: true } }),
    guardApplies ? loadGuard(userId) : null,
  ]);
  return { maxRiskPerTrade: user?.maxRiskPerTrade ?? 1, guardStatus: guard?.status ?? null };
}

import "server-only";
import type { EquityLog, FundedAccount } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { dayColumnKey } from "@/lib/time/format";
import { isSameTradingDay, MARKET_TIME_ZONE, startOfZonedDay } from "@/lib/time/trading-day";
import { evaluateFundedAccount, type EquityPoint } from "./evaluate";

type AccountWithLogs = FundedAccount & { equityLogs: EquityLog[] };

/** Null when an older account moved to its phase before that date was recorded. */
function phaseStart(a: FundedAccount): Date | null {
  if (a.phase > 1 && a.phaseStartedAt) return a.phaseStartedAt;
  if (a.phase > 1 && a.phase2StartBalance != null) return null;
  return startOfZonedDay(dayColumnKey(a.startDate), MARKET_TIME_ZONE);
}

function loggedPoints(a: AccountWithLogs, since: Date | null): EquityPoint[] {
  const logs = since ? a.equityLogs.filter((l) => l.date >= since) : [];
  const last = a.equityLogs.at(-1);
  const points = logs.map((l) => ({ at: l.date, equity: l.equity }));
  // The balance typed on the account itself may be newer than the last log.
  if (points.at(-1)?.equity !== a.currentEquity && (points.length > 0 || a.currentEquity !== a.startingBalance))
    points.push({ at: last?.date ?? a.startDate, equity: a.currentEquity });
  return points;
}

async function evaluate(a: AccountWithLogs, now: Date) {
  const base = (a.phase > 1 ? a.phase2StartBalance : null) ?? a.startingBalance;
  const since = phaseStart(a);
  const linked = Boolean(a.brokerSource && a.brokerAccount);
  const automatic = linked && since !== null;

  let points: EquityPoint[];
  let unknownResults = 0;
  let approximate = false;
  if (automatic) {
    const trades = await prisma.brokerTrade.findMany({
      where: { userId: a.userId, source: a.brokerSource!, account: a.brokerAccount, exitTime: { gte: since } },
      orderBy: { exitTime: "asc" },
      select: { exitTime: true, netPnl: true, costDataIncomplete: true },
    });
    unknownResults = trades.filter((t) => t.netPnl == null).length;
    approximate = trades.some((t) => t.costDataIncomplete);
    let equity = base;
    points = trades.flatMap((t) => (t.netPnl == null ? [] : [{ at: t.exitTime, equity: (equity += t.netPnl) }]));
  } else {
    points = loggedPoints(a, since);
  }

  const lastLog = a.equityLogs.at(-1);
  const state = evaluateFundedAccount({
    rules: a,
    base,
    points,
    now,
    todayPnl: !automatic && lastLog && isSameTradingDay(lastLog.date, now) ? lastLog.pnlToday : null,
  });
  return { ...a, base, points, automatic, needsPhaseStart: linked && since === null, unknownResults, approximate, state };
}

export type LoadedFundedAccount = Awaited<ReturnType<typeof evaluate>>;

/** The user's funded accounts, or the one asked for, with where each stands now. */
export async function loadFundedAccounts(userId: string, id?: string, now: Date = new Date()): Promise<LoadedFundedAccount[]> {
  const accounts = await prisma.fundedAccount.findMany({
    where: { userId, ...(id ? { id } : {}) },
    include: { equityLogs: { orderBy: { date: "asc" } } },
    orderBy: { createdAt: "desc" },
  });
  return Promise.all(accounts.map((a) => evaluate(a, now)));
}

/** Exchange accounts seen in the user's imports, to link to. */
export async function loadBrokerAccounts(userId: string): Promise<{ source: string; account: string }[]> {
  const rows = await prisma.brokerTrade.findMany({
    where: { userId, account: { not: null } },
    distinct: ["source", "account"],
    select: { source: true, account: true },
  });
  return rows.flatMap((r) => (r.account ? [{ source: r.source, account: r.account }] : []));
}

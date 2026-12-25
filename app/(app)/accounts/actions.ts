"use server";

import { assertId } from "@/lib/schemas/fields";
import { loadBrokerAccounts, loadFundedAccounts } from "@/lib/funded/load-accounts";
import { dayColumnKey } from "@/lib/time/format";
import { MARKET_TIME_ZONE, startOfZonedDay, tradingDayKey } from "@/lib/time/trading-day";
import { revalidatePath } from "next/cache";
import { ensureUser, getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import {
  optionalDate,
  optionalNumber,
  optionalString,
  requiredDate,
  requiredEnum,
  requiredInt,
  requiredNumber,
  requiredString,
} from "@/lib/schemas/form";
import type { AccountStatus, DailyLossBase, DrawdownMode } from "@prisma/client";

const ACCOUNT_STATUSES = ["ACTIVE", "PASSED", "FAILED", "REVIEW"] as const satisfies readonly AccountStatus[];

const DRAWDOWN_MODES = ["STATIC", "TRAILING", "EOD"] as const satisfies readonly DrawdownMode[];
const DAILY_LOSS_BASES = ["DAY_START", "DAY_HIGH"] as const satisfies readonly DailyLossBase[];

export async function saveAccount(accountId: string | null, form: FormData) {
  if (accountId !== null) assertId(accountId);
  const user = await ensureUser();

  const existing = accountId
    ? await prisma.fundedAccount.findFirst({ where: { id: accountId, userId: user.id }, select: { phaseStartedAt: true } })
    : null;
  // The form shows only the day; an unchanged day keeps the exact moment.
  const phaseDate = optionalDate(form, "phaseStartedAt", "Faz başlangıcı");
  const phaseDay = phaseDate && dayColumnKey(phaseDate);
  const phaseStartedAt =
    existing?.phaseStartedAt && tradingDayKey(existing.phaseStartedAt) === phaseDay
      ? existing.phaseStartedAt
      : phaseDay && startOfZonedDay(phaseDay, MARKET_TIME_ZONE);
  const brokerKey = optionalString(form, "broker");
  const broker = brokerKey
    ? (await loadBrokerAccounts(user.id)).find((b) => `${b.source}|${b.account}` === brokerKey)
    : undefined;

  // Validated rather than cast: a blank money field used to become NaN and fail
  // deep inside Prisma with an opaque message.
  const data = {
    userId:          user.id,
    firmName:        requiredString(form, "firmName", "Firma adı"),
    phase:           requiredInt(form, "phase", "Faz"),
    accountId:       optionalString(form, "accountId"),
    startingBalance: requiredNumber(form, "startingBalance", "Başlangıç bakiyesi"),
    currentEquity:   requiredNumber(form, "currentEquity", "Güncel bakiye"),
    profitTarget:    requiredNumber(form, "profitTarget", "Kâr hedefi"),
    maxDailyLoss:    requiredNumber(form, "maxDailyLoss", "Maks. günlük zarar"),
    maxTotalLoss:    requiredNumber(form, "maxTotalLoss", "Maks. toplam zarar"),
    drawdownMode:         requiredEnum(form, "drawdownMode", DRAWDOWN_MODES, "Drawdown türü"),
    drawdownLocksAtStart: form.get("drawdownLocksAtStart") === "on",
    dailyLossBase:        requiredEnum(form, "dailyLossBase", DAILY_LOSS_BASES, "Günlük limit tabanı"),
    minTradingDays:       optionalNumber(form, "minTradingDays", "Minimum gün"),
    consistencyPct:       optionalNumber(form, "consistencyPct", "Consistency"),
    phase2ProfitTarget:   optionalNumber(form, "phase2ProfitTarget", "Phase 2 hedefi"),
    phase2StartBalance:   optionalNumber(form, "phase2StartBalance", "Faz başlangıç bakiyesi"),
    phaseStartedAt:       phaseStartedAt || null,
    brokerSource:         broker?.source ?? null,
    brokerAccount:        broker?.account ?? null,
    status:          requiredEnum(form, "status", ACCOUNT_STATUSES, "Durum"),
    startDate:       requiredDate(form, "startDate", "Başlangıç tarihi"),
    endDate:         optionalDate(form, "endDate", "Bitiş tarihi"),
    notes:           optionalString(form, "notes"),
  };

  if (accountId) {
    await prisma.fundedAccount.update({ where: { id: accountId, userId: user.id }, data });
  } else {
    await prisma.fundedAccount.create({ data });
  }
  revalidatePath("/accounts");
}

export async function deleteAccount(accountId: string) {
  assertId(accountId);
  const user = await getSessionUser();
  await prisma.fundedAccount.delete({ where: { id: accountId, userId: user.id } });
  revalidatePath("/accounts");
}

/** Moves on only when the rules say the phase is passed, whatever the page showed. */
export async function advancePhase(accountId: string) {
  assertId(accountId);
  const user = await getSessionUser();
  const [account] = await loadFundedAccounts(user.id, accountId);
  if (!account) throw new Error("Account not found");

  const nextTarget = account.phase === 1 ? account.phase2ProfitTarget : account.profitTarget;
  if (account.phase < 3 && account.state.passed && nextTarget != null) {
    // Matching the phase again keeps a double click from skipping one.
    await prisma.fundedAccount.updateMany({
      where: { id: accountId, userId: user.id, phase: account.phase },
      data: {
        phase: account.phase + 1,
        phase2StartBalance: account.state.equity,
        phaseStartedAt: new Date(),
        currentEquity: account.state.equity,
        profitTarget: nextTarget,
        ...(account.phase === 2 ? { status: "PASSED" as const } : {}),
      },
    });
  }
  revalidatePath("/accounts");
}

export async function logEquity(accountId: string, form: FormData) {
  assertId(accountId);
  const user = await getSessionUser();

  const account = await prisma.fundedAccount.findFirst({ where: { id: accountId, userId: user.id } });
  if (!account) throw new Error("Account not found");

  const equity   = requiredNumber(form, "equity", "Equity");
  const pnlToday = optionalNumber(form, "pnlToday", "Günlük P&L");
  const note     = (form.get("note") as string) || null;

  await prisma.$transaction([
    prisma.equityLog.create({ data: { accountId, equity, pnlToday, note } }),
    prisma.fundedAccount.update({ where: { id: accountId }, data: { currentEquity: equity } }),
  ]);
  revalidatePath("/accounts");
}

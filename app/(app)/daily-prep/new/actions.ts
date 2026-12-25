"use server";

import { assertId } from "@/lib/schemas/fields";
import { parsePrep, prepColumns } from "@/lib/schemas/prep";
import { failure } from "@/lib/schemas/result";
import { prisma } from "@/lib/prisma";
import { ensureUser, requireUserId } from "@/lib/auth";
import { economicEventScope } from "@/lib/economic-events";
import { formatEt, tradingDateColumn } from "@/lib/time/format";
import { MARKET_TIME_ZONE, endOfZonedDay, startOfZonedDay } from "@/lib/time/trading-day";
import type { PrepFormData } from "./types";
import type { PrepCarryOver } from "@/lib/prep/carry-over";
import { decisionBlocks } from "@/lib/prep/go-rules";
import { loadGoContext } from "@/lib/prep/load-go-context";
import type { LevelType } from "@prisma/client";
import { revalidatePath } from "next/cache";

export type CalendarEventItem = {
  id: string;
  eventName: string;
  /** ET wall time, the zone the whole prep is written in. */
  timeStr: string;
  dateTime: string;
  noTradeBeforeMinutes: number | null;
  noTradeAfterMinutes: number | null;
  currency: string;
  impact: string;
  userRiskTag: string | null;
};

/**
 * Bu dosya `"use server"`, yani her export çağrılabilir bir endpoint.
 * `userId` bir zamanlar parametreydi ve doğrulanmıyordu — kimliği doğrulanmış
 * herhangi biri başkasının id'sini geçip onun takvim kayıtlarını okuyabiliyordu.
 * Kimlik artık oturumdan türetiliyor; her iki çağıran da zaten oturumdaydı.
 */
export async function getCalendarEventsForDate(dayKey: string): Promise<CalendarEventItem[]> {
  const userId = await requireUserId();
  // Haberin hangi gune dustugu piyasa gunune gore belirlenir; `setHours`
  // sunucunun saat dilimine bagliydi ve DST gecislerinde ayrica kayiyordu.
  const start = startOfZonedDay(dayKey, MARKET_TIME_ZONE);
  const end = endOfZonedDay(dayKey, MARKET_TIME_ZONE);

  const events = await prisma.economicEvent.findMany({
    where: { ...economicEventScope(userId), dateTime: { gte: start, lte: end } },
    orderBy: { dateTime: "asc" },
  });

  return events.map((e) => ({
    id: e.id,
    eventName: e.eventName,
    timeStr: formatEt(e.dateTime, "HH:mm"),
    dateTime: e.dateTime.toISOString(),
    noTradeBeforeMinutes: e.noTradeBeforeMinutes,
    noTradeAfterMinutes: e.noTradeAfterMinutes,
    currency: e.currency,
    impact: e.impact,
    userRiskTag: e.userRiskTag ?? null,
  }));
}

/**
 * "Son prep'ten kopyala" için yavaş değişen bağlamı getirir.
 *
 * "Dün" değil "en son": Pazartesi sabahı Cuma'nın prep'ini getirmeli.
 * Hangi alanların taşındığı `lib/prep/carry-over.ts`'te tek yerde tanımlı.
 */
export async function getLastPrepCarryOver(): Promise<PrepCarryOver | null> {
  const userId = await requireUserId();

  const last = await prisma.dailyPrep.findFirst({
    where: { userId },
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    select: {
      session: true,
      marketGroup: true,
      triad: true,
      primaryInstrument: true,
      secondaryInstruments: true,
      htfBias: true,
      htfBiasConfidence: true,
      htfInvalidation: true,
      htfBiasExplanation: true,
      weeklyPo3State: true,
      dailyPo3State: true,
      mmxmStage: true,
      mainLiquidityTarget: true,
      customLiqTarget: true,
    },
  });

  if (!last) return null;

  // Prisma enum'ları zaten string; form alanları da string tutuyor.
  return {
    session: last.session ?? "",
    marketGroup: last.marketGroup ?? "",
    triad: last.triad ?? "",
    primaryInstrument: last.primaryInstrument ?? "",
    secondaryInstruments: last.secondaryInstruments ?? [],
    htfBias: last.htfBias ?? "",
    htfBiasConfidence: last.htfBiasConfidence ?? "",
    htfInvalidation: last.htfInvalidation ?? "",
    htfBiasExplanation: last.htfBiasExplanation ?? "",
    weeklyPo3State: last.weeklyPo3State ?? "",
    dailyPo3State: last.dailyPo3State ?? "",
    mmxmStage: last.mmxmStage ?? "",
    mainLiquidityTarget: last.mainLiquidityTarget ?? "",
    customLiqTarget: last.customLiqTarget ?? "",
  };
}

/** Adım 5'in True Open fiyatlarını dolduracak kayıtlı seviyeler. */
export type TrueOpenLevel = { levelType: string; price: number; instrument: string };

const TRUE_OPEN_TYPES = ["TYO", "TMO", "TWO", "TDO", "TSO", "TMSO"] as const satisfies readonly LevelType[];

/**
 * Kullanıcının geçerli True Open seviyeleri, enstrümana göre gruplu.
 *
 * Enstrüman ancak Adım 1 doldurulunca belli olduğu için filtreleme sunucuda
 * değil istemcide yapılır: sonuç kümesi küçük (enstrüman × 6 tip), tek seferde
 * çekmek Adım 1 her değiştiğinde sunucuya gitmekten iyi.
 */
export async function getTrueOpenLevels(): Promise<Record<string, TrueOpenLevel[]>> {
  const userId = await requireUserId();
  const now = new Date();

  const levels = await prisma.level.findMany({
    where: {
      userId,
      levelType: { in: [...TRUE_OPEN_TYPES] },
      status: "ACTIVE",
      AND: [
        { OR: [{ dateValidFrom: null }, { dateValidFrom: { lte: now } }] },
        { OR: [{ dateValidTo: null }, { dateValidTo: { gte: now } }] },
      ],
    },
    orderBy: { createdAt: "desc" },
    select: { levelType: true, price: true, instrument: true },
  });

  const byInstrument: Record<string, TrueOpenLevel[]> = {};
  for (const level of levels) {
    // Seviyeler kaydedilirken büyük harfe çevriliyor; karşılaştırma da öyle olsun.
    const key = level.instrument.toUpperCase();
    (byInstrument[key] ??= []).push({
      levelType: level.levelType,
      price: level.price,
      instrument: key,
    });
  }
  return byInstrument;
}

function computeCompletionScore(data: PrepFormData): number {
  let score = 0;
  if (data.triad && data.primaryInstrument && data.session) score += 10;
  if (data.htfBias && data.htfBiasExplanation) score += 20;
  if (data.activeCycleWeekly && data.activeCycleDaily) score += 15;
  const toFilled = Object.values(data.trueOpens).filter((v) => v.price).length;
  if (toFilled >= 2) score += 15;
  if (data.dfr.dfrHigh && data.dfr.dfrLow) score += 10;
  if (data.ssmt.formed) score += 15;
  if (data.confirmation.confirmationType) score += 10;
  if (data.entry.riskPercent) score += 5;
  return Math.min(score, 100);
}

/** `blocks` says why the server refused the decision; nothing was saved then. */
export type SavePrepResult = { ok: true } | { ok: false; blocks: string[]; error?: string };

export async function updateDailyPrep(prepId: string, input: PrepFormData): Promise<SavePrepResult> {
  assertId(prepId);
  // Derive userId from the authenticated session, not a client-supplied argument.
  const userId = await requireUserId();

  let data;
  try {
    data = parsePrep(input);
  } catch (e) {
    return { ...failure(e), blocks: [] };
  }

  // Karar kurallari sunucuda yeniden calisiyor. Istemcideki kilit yalnizca
  // arayuz kolayligidir: kullanici GO secip geri donup stop'u silerse secim
  // state'te kaliyor, ayrica "use server" action'i dogrudan cagrilabiliyor.
  const existing = await prisma.dailyPrep.findFirst({
    where: { id: prepId, userId },
    select: { date: true, goNoGoStatus: true },
  });
  if (!existing) throw new Error("Prep not found");
  if (data.goNoGoStatus) {
    const blocks = decisionBlocks(data, data.goNoGoStatus, await loadGoContext(userId, existing));
    if (blocks.length > 0) return { ok: false, blocks };
  }

  const completionScore = computeCompletionScore(data);

  await prisma.dailyPrep.updateMany({
    where: { id: prepId, userId },
    data: {
      ...prepColumns(data),
      completionScore,
    },
  });

  revalidatePath("/daily-prep");
  revalidatePath("/dashboard");
  revalidatePath(`/daily-prep/${prepId}`);
  return { ok: true };
}

export async function saveDailyPrep(input: PrepFormData): Promise<SavePrepResult> {
  const { id: userId } = await ensureUser();

  let data;
  try {
    data = parsePrep(input);
  } catch (e) {
    return { ...failure(e), blocks: [] };
  }

  // Karar kurallari sunucuda yeniden calisiyor. Istemcideki kilit yalnizca
  // arayuz kolayligidir: kullanici GO secip geri donup stop'u silerse secim
  // state'te kaliyor, ayrica "use server" action'i dogrudan cagrilabiliyor.
  if (data.goNoGoStatus) {
    const blocks = decisionBlocks(data, data.goNoGoStatus, await loadGoContext(userId));
    if (blocks.length > 0) return { ok: false, blocks };
  }

  const completionScore = computeCompletionScore(data);

  await prisma.dailyPrep.create({
    data: {
      userId,
      date: tradingDateColumn(new Date()),
      ...prepColumns(data),
      completionScore,
    },
  });

  revalidatePath("/daily-prep");
  revalidatePath("/dashboard");
  return { ok: true };
}

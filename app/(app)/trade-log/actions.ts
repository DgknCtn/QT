"use server";

import { reportError } from "@/lib/observability/report";
import { z } from "zod";
import { assertId, decimal, httpsLink, parseInput, text } from "@/lib/schemas/fields";
import { failure, type ActionResult } from "@/lib/schemas/result";
import { findSuperseded } from "@/lib/broker/supersede";
import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import type { ParsedTradeRow } from "@/lib/broker/parsed-row";
import { importFileSchema, importPayloadSchema, type ImportFile } from "@/lib/broker/parsed-row-schema";
import { storedRef } from "@/lib/broker/external-ref";
import { rankMatchCandidates, type ScoredCandidate } from "@/lib/broker/match";
import { assertOwnsBrokerTrade, assertOwnsTrade } from "@/lib/auth/assert-owns";

function revalidateBrokerPages() {
  for (const path of ["/trade-log", "/dashboard", "/analytics"]) revalidatePath(path);
}

/**
 * Önizlemede seçilen pozisyonları kaydeder.
 *
 * `rows` istemciden geliyor — ayrıştırma tarayıcıda yapıldığı için
 * bu satırlar parser'ın ürettikleriyle aynı olmak zorunda değil. Bu yüzden
 * kaydetmeden önce yeniden doğrulanıyorlar; `userId` zaten oturumdan geliyor.
 */
export type ImportResult =
  | { ok: true; imported: number; skipped: number; replaced: number }
  | { ok: false; error: string }
  /** Nothing was saved: this many stored positions would be replaced, so ask first. */
  | { ok: false; replaces: number };

export async function commitImport(
  rows: ParsedTradeRow[],
  file: ImportFile,
  replaceOld = false
): Promise<ImportResult> {
  const userId = await requireUserId();

  const parsed = importPayloadSchema.safeParse(rows);
  const parsedFile = importFileSchema.safeParse(file);
  const issue = parsed.error?.issues[0] ?? parsedFile.error?.issues[0];
  if (!parsed.success || !parsedFile.success) {
    const where = issue?.path.length ? ` (${issue.path.join(".")})` : "";
    return { ok: false, error: `İçe aktarma verisi geçersiz${where}: ${issue?.message ?? "bilinmeyen hata"}` };
  }
  const { source, name, hash, timeZone, coveredFrom, coveredUntil, warnings } = parsedFile.data;
  if (parsed.data.some((r) => r.source !== source))
    return { ok: false, error: "İçe aktarma verisi geçersiz: satırlar seçilen kaynağa ait değil." };

  // A file cannot vouch for the future, whatever its clock said.
  const now = new Date();
  const until = coveredUntil ? new Date(coveredUntil) : null;

  const incoming = parsed.data.map((r) => ({ ...r, externalRef: storedRef(userId, r) }));

  const result = await prisma.$transaction(async (tx): Promise<ImportResult> => {
    const stored = await tx.brokerTrade.findMany({
      where: { userId, source },
      select: {
        id: true, externalRef: true, account: true, instrument: true, direction: true, quantity: true,
        entryPrice: true, exitPrice: true, entryTime: true, exitTime: true,
        riskUsd: true, journalNote: true, chartUrl: true, tradeId: true,
      },
    });
    const { replacements, partial } = findSuperseded(stored, incoming, source);
    if (replacements.length > 0 && !replaceOld) return { ok: false, replaces: replacements.length };

    // What the user added to an old position moves to the one that takes its place.
    const kept = new Map<string, { riskUsd: number | null; journalNote: string | null; chartUrl: string | null; tradeId: string | null }>();
    const storedById = new Map(stored.map((s) => [s.id, s]));
    for (const { oldId, newRef } of replacements) {
      const old = storedById.get(oldId)!;
      const prev = kept.get(newRef);
      kept.set(newRef, {
        riskUsd: prev?.riskUsd ?? old.riskUsd,
        journalNote: [prev?.journalNote, old.journalNote].filter(Boolean).join("\n\n") || null,
        chartUrl: prev?.chartUrl ?? old.chartUrl,
        tradeId: prev?.tradeId ?? old.tradeId,
      });
    }
    if (replacements.length > 0) {
      await tx.brokerTrade.deleteMany({ where: { userId, id: { in: replacements.map((r) => r.oldId) } } });
    }
    const partialRefs = new Set(partial);
    const fresh = incoming.filter((r) => !partialRefs.has(r.externalRef));
    const notes = [
      ...(partial.length > 0
        ? [`${partial.length} pozisyon atlandı: dosya, zaten kayıtlı bir pozisyonun ortasında başlıyor ya da bitiyor.`]
        : []),
      ...(replacements.length > 0
        ? [`${replacements.length} eski pozisyon yenisiyle değiştirildi. Bu import geri alınırsa eskiler geri gelmez.`]
        : []),
    ];

    const batch = await tx.importBatch.create({
      data: {
        userId, source, fileName: name, fileHash: hash, timeZone, warnings: [...warnings, ...notes],
        coveredFrom: coveredFrom ? new Date(coveredFrom) : null,
        coveredUntil: until && until > now ? now : until,
        importedCount: 0,
        skippedCount: 0,
      },
    });
    const { count } = await tx.brokerTrade.createMany({
      data: fresh.map((r) => ({
        userId,
        ...kept.get(r.externalRef),
        importBatchId: batch.id,
        source: r.source,
        account: r.account,
        instrument: r.instrument,
        direction: r.direction,
        quantity: r.quantity,
        entryPrice: r.entryPrice,
        exitPrice: r.exitPrice,
        entryTime: new Date(r.entryTime),
        exitTime: new Date(r.exitTime),
        durationSec: r.durationSec,
        grossPnl: r.grossPnl,
        commission: r.commission,
        fees: r.fees,
        netPnl: r.netPnl,
        externalRef: r.externalRef,
        session: r.session,
        quarter90: r.quarter90,
        quarterMicro: r.quarterMicro,
        fundingFee: r.fundingFee,
        baseAsset: r.baseAsset,
        costDataIncomplete: r.costDataIncomplete ?? false,
        uncountedFees: r.uncountedFees,
      })),
      skipDuplicates: true,
    });
    await tx.importBatch.update({
      where: { id: batch.id },
      data: { importedCount: count, skippedCount: incoming.length - count },
    });
    return { ok: true, imported: count, skipped: incoming.length - count, replaced: replacements.length };
  }, { timeout: 20_000 }).catch(async (e) => {
    await reportError("import", e);
    throw e;
  });

  if (result.ok) revalidateBrokerPages();
  return result;
}

/** Deletes one import and the positions that came with it, nothing else. */
export async function undoImport(batchId: string): Promise<{ deleted: number }> {
  assertId(batchId);
  const userId = await requireUserId();
  const [{ count }] = await prisma.$transaction([
    prisma.brokerTrade.deleteMany({ where: { userId, importBatchId: batchId } }),
    prisma.importBatch.deleteMany({ where: { userId, id: batchId } }),
  ]);
  revalidateBrokerPages();
  return { deleted: count };
}

/** The user's word that there is nothing to import up to now. */
export async function confirmNoTrades(): Promise<void> {
  const userId = await requireUserId();
  await prisma.user.update({ where: { id: userId }, data: { noTradesUntil: new Date() } });
  revalidatePath("/dashboard");
}

export async function deleteBrokerTrade(id: string): Promise<void> {
  assertId(id);
  const userId = await requireUserId();
  await prisma.brokerTrade.deleteMany({ where: { id, userId } });
  revalidateBrokerPages();
}

const detailsSchema = z.object({
  riskUsd: decimal("Risk ($)").refine((n) => n === null || n >= 0, "Risk ($) negatif olamaz."),
  journalNote: text("Not"),
  chartUrl: httpsLink("Grafik bağlantısı"),
});

export async function updateBrokerTradeDetails(
  id: string,
  input: { riskUsd: number | null; journalNote: string | null; chartUrl: string | null }
): Promise<ActionResult> {
  const userId = await requireUserId();
  let data;
  try {
    data = parseInput(detailsSchema, input);
  } catch (e) {
    return failure(e);
  }
  await prisma.brokerTrade.updateMany({
    where: { id, userId },
    data: {
      riskUsd: data.riskUsd,
      journalNote: data.journalNote || null,
      chartUrl: data.chartUrl || null,
    },
  });
  revalidatePath("/trade-log");
  revalidatePath(`/trade-log/${id}`);
  return { ok: true };
}

// ─── Journal eşleştirme ─────────────────────────────────────────────────────

/**
 * Bu broker pozisyonuna bağlanabilecek journal kayıtları, en olası önce.
 *
 * Şemadaki `BrokerTrade.tradeId` baştan beri vardı ama onu kuran bir akış
 * yoktu: plan ile gerçek sonuç birbirini hiç görmüyordu.
 */
export async function getMatchCandidates(brokerTradeId: string): Promise<ScoredCandidate[]> {
  assertId(brokerTradeId);
  const userId = await requireUserId();

  const broker = await prisma.brokerTrade.findFirst({
    where: { id: brokerTradeId, userId },
    select: { instrument: true, direction: true, entryTime: true },
  });
  if (!broker) throw new Error("Pozisyon bulunamadı.");

  // Pencere bilerek geniş: kullanıcı journal kaydının tarihini işlem
  // gününden farklı girmiş olabilir. Eleme değil sıralama yapıyoruz.
  const from = new Date(broker.entryTime);
  from.setDate(from.getDate() - 3);
  const to = new Date(broker.entryTime);
  to.setDate(to.getDate() + 3);

  const candidates = await prisma.trade.findMany({
    where: { userId, date: { gte: from, lte: to } },
    select: { id: true, date: true, instrument: true, direction: true, setupType: true, result: true },
    orderBy: { date: "desc" },
    take: 50,
  });

  return rankMatchCandidates(broker, candidates);
}

/**
 * Broker pozisyonunu bir journal kaydına bağlar (veya `null` ile bağı koparır).
 *
 * Her iki tarafın sahipliği ayrı ayrı doğrulanır: `brokerTrade` filtresi
 * `tradeId`'yi korumaz — bkz. lib/auth/assert-owns.ts.
 */
export async function linkBrokerTradeToJournal(
  brokerTradeId: string,
  tradeId: string | null,
): Promise<void> {
  assertId(brokerTradeId);
  if (tradeId !== null) assertId(tradeId);
  const userId = await requireUserId();

  await assertOwnsBrokerTrade(userId, brokerTradeId);
  const ownedTradeId = await assertOwnsTrade(userId, tradeId);

  await prisma.brokerTrade.updateMany({
    where: { id: brokerTradeId, userId },
    data: { tradeId: ownedTradeId },
  });

  revalidatePath("/trade-log");
  revalidatePath(`/trade-log/${brokerTradeId}`);
  revalidatePath("/analytics");
}

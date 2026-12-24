"use server";

import { prisma } from "@/lib/prisma";
import { requireUserId } from "@/lib/auth";
import { revalidatePath } from "next/cache";
import type { ParsedTradeRow } from "@/lib/broker/parsed-row";
import { importFileSchema, importPayloadSchema, type ImportFile } from "@/lib/broker/parsed-row-schema";
import { storedRef } from "@/lib/broker/external-ref";
import { rankMatchCandidates, type ScoredCandidate } from "@/lib/broker/match";
import { assertOwnsBrokerTrade, assertOwnsTrade } from "@/lib/auth/assert-owns";

function revalidateBrokerPages() {
  for (const path of ["/trade-log", "/binance-log", "/okx-log", "/dashboard", "/analytics"]) revalidatePath(path);
}

/**
 * Önizlemede seçilen pozisyonları kaydeder.
 *
 * `rows` istemciden geliyor — ayrıştırma tarayıcıda yapıldığı için
 * bu satırlar parser'ın ürettikleriyle aynı olmak zorunda değil. Bu yüzden
 * kaydetmeden önce yeniden doğrulanıyorlar; `userId` zaten oturumdan geliyor.
 */
export type ImportResult = { ok: true; imported: number; skipped: number } | { ok: false; error: string };

export async function commitImport(rows: ParsedTradeRow[], file: ImportFile): Promise<ImportResult> {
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

  const imported = await prisma.$transaction(async (tx) => {
    const batch = await tx.importBatch.create({
      data: {
        userId, source, fileName: name, fileHash: hash, timeZone, warnings,
        coveredFrom: coveredFrom ? new Date(coveredFrom) : null,
        coveredUntil: until && until > now ? now : until,
        importedCount: 0,
        skippedCount: 0,
      },
    });
    const { count } = await tx.brokerTrade.createMany({
      data: parsed.data.map((r) => ({
        userId,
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
        externalRef: storedRef(userId, r),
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
      data: { importedCount: count, skippedCount: parsed.data.length - count },
    });
    return count;
  });

  revalidateBrokerPages();
  return { ok: true, imported, skipped: parsed.data.length - imported };
}

/** Deletes one import and the positions that came with it, nothing else. */
export async function undoImport(batchId: string): Promise<{ deleted: number }> {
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
  const userId = await requireUserId();
  await prisma.brokerTrade.deleteMany({ where: { id, userId } });
  revalidateBrokerPages();
}

export async function updateBrokerTradeDetails(
  id: string,
  data: { riskUsd: number | null; journalNote: string | null; chartUrl: string | null }
): Promise<void> {
  const userId = await requireUserId();
  await prisma.brokerTrade.updateMany({
    where: { id, userId },
    data: {
      riskUsd: data.riskUsd,
      journalNote: data.journalNote,
      chartUrl: data.chartUrl,
    },
  });
  revalidatePath("/trade-log");
  revalidatePath("/binance-log");
  revalidatePath("/okx-log");
  revalidatePath(`/trade-log/${id}`);
}

// ─── Journal eşleştirme ─────────────────────────────────────────────────────

/**
 * Bu broker pozisyonuna bağlanabilecek journal kayıtları, en olası önce.
 *
 * Şemadaki `BrokerTrade.tradeId` baştan beri vardı ama onu kuran bir akış
 * yoktu: plan ile gerçek sonuç birbirini hiç görmüyordu.
 */
export async function getMatchCandidates(brokerTradeId: string): Promise<ScoredCandidate[]> {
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

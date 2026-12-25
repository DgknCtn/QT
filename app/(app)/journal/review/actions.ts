"use server";

import { assertId } from "@/lib/schemas/fields";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireUserId } from "@/lib/auth";
import { assertOwnsTrade } from "@/lib/auth/assert-owns";
import { prisma } from "@/lib/prisma";
import { REVIEW_SELECT } from "@/lib/journal/load-review-queue";
import { buildDraft, findPlan, reviewKey } from "@/lib/journal/review-queue";
import { MISTAKE_TAGS } from "@/lib/journal/tags";
import { replaceTradeTags } from "@/lib/journal/trade-tags";

const idsSchema = z.array(z.string().min(1).max(50)).min(1).max(500);
const reviewSchema = z.object({
  positionIds: idsSchema,
  setupType: z.enum(["REVERSAL", "CONTINUATION", "EXPANSION", "RETRACEMENT", "CUSTOM"]),
  planFollowed: z.enum(["YES", "NO", "PARTIAL"]),
  mistakes: z.array(z.string().refine((t) => MISTAKE_TAGS.includes(t), "bilinmeyen etiket")).max(MISTAKE_TAGS.length),
});

export type ReviewInput = z.input<typeof reviewSchema>;
export type ReviewResult = { ok: true } | { ok: false; error: string };

const STALE = "Bu işlemler bu arada değişmiş. Sayfayı yenile.";

function done(): ReviewResult {
  for (const path of ["/journal", "/journal/review", "/dashboard", "/analytics", "/trade-log"]) revalidatePath(path);
  return { ok: true };
}

/** Writes one confirmed draft to the journal. The figures are read again here, not taken from the browser. */
export async function confirmReview(input: ReviewInput): Promise<ReviewResult> {
  const userId = await requireUserId();
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "Setup ve plan seçimini kontrol et." };
  const { setupType, planFollowed, mistakes } = parsed.data;
  const positionIds = [...new Set(parsed.data.positionIds)];

  return prisma.$transaction(async (tx): Promise<ReviewResult> => {
    const positions = await tx.brokerTrade.findMany({
      where: { id: { in: positionIds }, userId, tradeId: null, netPnl: { not: null } },
      select: REVIEW_SELECT,
    });
    if (positions.length !== positionIds.length || new Set(positions.map(reviewKey)).size !== 1)
      return { ok: false, error: STALE };

    const { exitPrice: _exitPrice, ...draft } = buildDraft(positions);
    const preps = await tx.dailyPrep.findMany({
      where: { userId, date: draft.date },
      select: { id: true, date: true, createdAt: true, goNoGoStatus: true },
    });
    const { prepId, goStatusAtEntry } = findPlan(positions, preps);

    const trade = await tx.trade.create({
      data: {
        userId,
        ...draft,
        setupType,
        entryModel: "NO_ENTRY",
        planFollowed,
        goStatusAtEntry,
        dailyPrepId: prepId,
        // The score needs a stop and a target, which the exchange does not give.
        processGrade: "UNREVIEWED",
      },
    });
    await replaceTradeTags(tx, userId, trade.id, { mistakes, positives: [] });
    const { count } = await tx.brokerTrade.updateMany({
      where: { id: { in: positionIds }, userId, tradeId: null },
      data: { tradeId: trade.id },
    });
    if (count !== positionIds.length) throw new Error("Positions were linked meanwhile");
    return done();
  }, { timeout: 15_000 });
}

/** Ties the positions to an entry the user had already written by hand. */
export async function linkReview(positionIds: string[], tradeId: string): Promise<ReviewResult> {
  assertId(tradeId);
  const userId = await requireUserId();
  const ids = idsSchema.safeParse(positionIds);
  if (!ids.success) return { ok: false, error: STALE };
  const ownTradeId = await assertOwnsTrade(userId, tradeId);
  const { count } = await prisma.brokerTrade.updateMany({
    where: { id: { in: ids.data }, userId, tradeId: null },
    data: { tradeId: ownTradeId },
  });
  return count > 0 ? done() : { ok: false, error: STALE };
}

"use server";

import { assertId } from "@/lib/schemas/fields";
import { replaceTradeTags } from "@/lib/journal/trade-tags";
import { requireUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { assertOwnScreenshotPaths } from "@/lib/storage/screenshots";
import { revalidatePath } from "next/cache";
import { parseTrade } from "@/lib/schemas/trade";
import { failure, type ActionResult } from "@/lib/schemas/result";
import { computeProcessScore } from "@/lib/journal/process-score";
import { assertOwnsDailyPrep } from "@/lib/auth/assert-owns";

export async function deleteTrade(id: string) {
  assertId(id);
  const userId = await requireUserId();

  await prisma.trade.deleteMany({ where: { id, userId } });
  revalidatePath("/journal");
}

export async function updateTrade(
  tradeId: string,
  form: Record<string, unknown>,
  newScreenshots: { url: string; type: string }[]
): Promise<ActionResult> {
  const userId = await requireUserId();

  const existing = await prisma.trade.findFirst({ where: { id: tradeId, userId } });
  if (!existing) throw new Error("Trade not found");

  let parsed;
  try {
    parsed = parseTrade(form, newScreenshots);
  } catch (e) {
    return failure(e);
  }
  const { mistakeTags, positiveTags, screenshots } = parsed;
  const screenshotPaths = assertOwnScreenshotPaths(screenshots.map((s) => s.url), userId);

  // Bagli prep'in bu kullaniciya ait oldugu, iliski kurulmadan once dogrulanir.
  // Trade'in kendi userId filtresi bu iliskiyi korumuyor.
  const ownedPrepId = await assertOwnsDailyPrep(userId, parsed.dailyPrepId);

  const { score, grade } = computeProcessScore(form, mistakeTags);

  // One transaction: a failure halfway must not leave the trade without its tags.
  await prisma.$transaction(async (tx) => {
    await tx.trade.update({
      where: { id: tradeId, userId },
      data: {
        ...parsed.columns,
        processScore: score,
        processGrade: grade as "A_PLUS" | "B" | "C" | "RULE_BREAK" | "UNREVIEWED",
        dailyPrepId: ownedPrepId,
      },
    });

    await replaceTradeTags(tx, userId, tradeId, { mistakes: mistakeTags, positives: positiveTags });

    // Append new screenshots
    await tx.screenshot.createMany({
      data: screenshots.map(({ type }, i) => ({
        userId,
        tradeId,
        fileUrl: screenshotPaths[i],
        screenshotType: type,
      })),
    });
  });

  revalidatePath(`/journal/${tradeId}`);
  revalidatePath("/journal");
  revalidatePath("/dashboard");
  revalidatePath("/analytics");
  return { ok: true };
}

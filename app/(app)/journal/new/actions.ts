"use server";

import { replaceTradeTags } from "@/lib/journal/trade-tags";
import { prisma } from "@/lib/prisma";
import { ensureUser } from "@/lib/auth";
import { assertOwnScreenshotPaths } from "@/lib/storage/screenshots";
import { revalidatePath } from "next/cache";
import { parseTrade } from "@/lib/schemas/trade";
import { failure, type ActionResult } from "@/lib/schemas/result";
import { computeProcessScore } from "@/lib/journal/process-score";
import { assertOwnsDailyPrep } from "@/lib/auth/assert-owns";

export async function saveTrade(
  form: Record<string, unknown>,
  images: { url: string; type: string }[]
): Promise<ActionResult> {
  // userId is derived from the session, never accepted from the caller --
  // otherwise a client could write trades into someone else's journal.
  const { id: userId } = await ensureUser();
  let parsed;
  try {
    parsed = parseTrade(form, images);
  } catch (e) {
    return failure(e);
  }
  const { mistakeTags, positiveTags, screenshots } = parsed;
  const screenshotPaths = assertOwnScreenshotPaths(screenshots.map((s) => s.url), userId);

  // Bagli prep'in bu kullaniciya ait oldugu, iliski kurulmadan once dogrulanir.
  // Trade'in kendi userId filtresi bu iliskiyi korumuyor.
  const ownedPrepId = await assertOwnsDailyPrep(userId, parsed.dailyPrepId);

  const { score, grade } = computeProcessScore(form, mistakeTags);

  await prisma.$transaction(async (tx) => {
  const trade = await tx.trade.create({
    data: {
      userId,
      ...parsed.columns,
      processScore: score,
      processGrade: grade as "A_PLUS" | "B" | "C" | "RULE_BREAK" | "UNREVIEWED",
      dailyPrepId: ownedPrepId,
    },
  });

  await replaceTradeTags(tx, userId, trade.id, { mistakes: mistakeTags, positives: positiveTags });

  await tx.screenshot.createMany({
      data: screenshots.map(({ type }, i) => ({
        userId,
        tradeId: trade.id,
        fileUrl: screenshotPaths[i],
        screenshotType: type,
      })),
    });
  });

  revalidatePath("/journal");
  revalidatePath("/dashboard");
  revalidatePath("/analytics");
  return { ok: true };
}

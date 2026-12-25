import "server-only";
import { prisma } from "@/lib/prisma";

/**
 * Everything stored about one person. A new table with an owner has to be added
 * here; `account.test.ts` fails until it is.
 */
export async function collectUserData(userId: string) {
  const where = { userId };
  // One at a time: the connection pool is small and shared with everyone's pages.
  return {
    user: await prisma.user.findUnique({ where: { id: userId } }),
    dailyPrep: await prisma.dailyPrep.findMany({ where }),
    level: await prisma.level.findMany({ where }),
    dFR: await prisma.dFR.findMany({ where }),
    sSMTEvent: await prisma.sSMTEvent.findMany({ where }),
    confirmation: await prisma.confirmation.findMany({ where }),
    trade: await prisma.trade.findMany({ where, include: { tags: { select: { tag: { select: { name: true, category: true } } } } } }),
    tag: await prisma.tag.findMany({ where }),
    screenshot: await prisma.screenshot.findMany({ where }),
    conceptProgress: await prisma.conceptProgress.findMany({ where }),
    economicEvent: await prisma.economicEvent.findMany({ where }),
    monthlyGoal: await prisma.monthlyGoal.findMany({ where }),
    fundedAccount: await prisma.fundedAccount.findMany({ where, include: { equityLogs: true } }),
    menteeProfile: await prisma.menteeProfile.findMany({ where }),
    mentorNote: await prisma.mentorNote.findMany({ where: { menteeId: userId } }),
    lessonProgress: await prisma.lessonProgress.findMany({ where }),
    experiment: await prisma.experiment.findMany({ where }),
    weeklyReview: await prisma.weeklyReview.findMany({ where }),
    playbookEntry: await prisma.playbookEntry.findMany({ where }),
    brokerTrade: await prisma.brokerTrade.findMany({ where }),
    importBatch: await prisma.importBatch.findMany({ where }),
  };
}

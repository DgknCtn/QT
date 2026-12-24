import "server-only";
import { prisma } from "@/lib/prisma";
import { addDaysToColumn } from "@/lib/time/format";

/** What the user promised in the review of the week before `weekStart`, if anything. */
export async function lastCommitment(userId: string, weekStart: Date): Promise<string | null> {
  const review = await prisma.weeklyReview.findUnique({
    where: { userId_weekStart: { userId, weekStart: addDaysToColumn(weekStart, -7) } },
    select: { commitment: true },
  });
  return review?.commitment?.trim() || null;
}

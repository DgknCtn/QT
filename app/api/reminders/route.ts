import { economicEventScope } from "@/lib/economic-events";
import { loadReviewQueue } from "@/lib/journal/load-review-queue";
import type { ReminderFacts } from "@/lib/notifications/reminders";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { tradingDateColumn } from "@/lib/time/format";

/** What the open app needs to decide on a reminder. */
export async function GET() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const now = new Date();
  const [preps, queue, events] = await Promise.all([
    prisma.dailyPrep.count({ where: { userId: user.id, date: tradingDateColumn(now) } }),
    loadReviewQueue(user.id, { now }),
    prisma.economicEvent.findMany({
      where: {
        AND: [economicEventScope(user.id), { OR: [{ impact: "HIGH" }, { userRiskTag: { in: ["HIGH_RISK", "NO_TRADE_WINDOW"] } }] }],
        dateTime: { gt: now, lte: new Date(now.getTime() + 3_600_000) },
      },
      select: { id: true, eventName: true, currency: true, dateTime: true },
    }),
  ]);
  const facts: ReminderFacts = {
    prepMissing: preps === 0,
    waiting: queue.length,
    events: events.map((e) => ({ id: e.id, name: `${e.currency} ${e.eventName}`, at: e.dateTime.toISOString() })),
  };
  return Response.json(facts, { headers: { "Cache-Control": "private, no-store" } });
}

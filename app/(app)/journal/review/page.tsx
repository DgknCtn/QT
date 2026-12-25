import { Page } from "@/components/ui-kit/page-header";
import Link from "next/link";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { createClient } from "@/lib/supabase/server";
import { rankMatchCandidates } from "@/lib/broker/match";
import { buildDraft, findPlan, REVIEW_WINDOW_DAYS } from "@/lib/journal/review-queue";
import { loadReviewQueue } from "@/lib/journal/load-review-queue";
import { ReviewQueue, type ReviewCard } from "./review-queue";

/** Cards sent at once; saving one brings in the next. */
const MAX_CARDS = 50;

export default async function ReviewPage({ searchParams }: { searchParams: Promise<{ all?: string }> }) {
  const all = (await searchParams).all === "1";
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const groups = await loadReviewQueue(user.id, { all });
  const shown = groups.slice(0, MAX_CARDS).map((g) => ({ ...g, draft: buildDraft(g.positions) }));
  const dates = shown.map((g) => g.draft.date);
  const [preps, trades] = await Promise.all([
    prisma.dailyPrep.findMany({
      where: { userId: user.id, date: { in: dates } },
      select: { id: true, date: true, createdAt: true, goNoGoStatus: true },
    }),
    // Entries with no exchange position yet: the same trade may be written there already.
    prisma.trade.findMany({
      where: { userId: user.id, date: { in: dates }, brokerTrades: { none: {} }, result: { notIn: ["NO_TRADE", "MISSED"] } },
      select: { id: true, date: true, instrument: true, direction: true, setupType: true, result: true },
    }),
  ]);

  const cards: ReviewCard[] = shown.map(({ key, positions, draft }) => {
    const match = rankMatchCandidates(positions[0], trades).find((c) => c.score === 3);
    return {
      key,
      positionIds: positions.map((p) => p.id),
      instrument: draft.instrument,
      direction: draft.direction,
      session: positions[0].session,
      quarters: [...new Set(positions.map((p) => p.quarter90).filter((q) => q !== null))],
      entryTime: positions[0].entryTime.toISOString(),
      entryPrice: draft.entryPrice,
      exitPrice: draft.exitPrice,
      netPnl: draft.pnlCurrency,
      plan: findPlan(positions, preps).goStatusAtEntry,
      match: match ? { id: match.id, setupType: match.setupType, result: match.result } : null,
    };
  });

  return (
    <Page width="narrow">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold" style={{ color: "var(--color-text-primary)" }}>İncelenecekler</h1>
          <p className="text-xs mt-0.5" style={{ color: "var(--color-text-muted)" }}>
            {all ? "Günlüğe yazılmamış tüm pozisyonlar" : `Son ${REVIEW_WINDOW_DAYS} günde kapanan, günlüğe yazılmamış pozisyonlar`}.
            Onaylamadan hiçbir şey istatistiğe girmez.
          </p>
        </div>
        <Link href={all ? "/journal/review" : "/journal/review?all=1"} className="text-xs flex-shrink-0" style={{ color: "var(--color-accent)" }}>
          {all ? `Son ${REVIEW_WINDOW_DAYS} gün` : "Eskileri de göster"}
        </Link>
      </div>
      <ReviewQueue key={String(all)} cards={cards} total={groups.length} />
    </Page>
  );
}

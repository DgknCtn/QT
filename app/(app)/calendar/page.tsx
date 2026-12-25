import { Page, PageHeader } from "@/components/ui-kit/page-header";
import { MARKET_TIME_ZONE, tradingDayKey, zonedParts } from "@/lib/time/trading-day";
import { dayColumnKey, zonedInputToUtc } from "@/lib/time/format";
import { requireUserId } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { economicEventScope } from "@/lib/economic-events";
import { addDays, subDays } from "date-fns";
import { CalendarClient } from "./calendar-client";
import { InvestingCalendarWidget } from "@/components/investing-calendar-widget";
import { MonthlyQuarterGrid } from "./monthly-quarter-grid";

/** First day of a month as a key; month 13 rolls into the next year. */
function monthStart(year: number, month: number): string {
  return dayColumnKey(new Date(Date.UTC(year, month - 1, 1)));
}

export default async function CalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ qYear?: string; qMonth?: string }>;
}) {
  const sp = await searchParams;
  const userId = await requireUserId();

  const now = new Date();
  const today = zonedParts(now, MARKET_TIME_ZONE);
  const qYear = parseInt(sp.qYear ?? String(today.y), 10);
  const qMonth = parseInt(sp.qMonth ?? String(today.mo), 10);

  // Two different ranges on purpose: the list below shows what's coming up,
  // while the quarter grid shows whichever month the user navigated to.
  // Deriving the grid from the rolling window meant other months rendered
  // with no event markers at all.
  const [dbUser, events, monthEvents] = await Promise.all([
    prisma.user.findUnique({ where: { id: userId }, select: { role: true } }),
    prisma.economicEvent.findMany({
      where: {
        ...economicEventScope(userId),
        dateTime: { gte: subDays(now, 7), lte: addDays(now, 30) },
      },
      orderBy: { dateTime: "asc" },
    }),
    prisma.economicEvent.findMany({
      where: {
        ...economicEventScope(userId),
        dateTime: {
          gte: zonedInputToUtc(monthStart(qYear, qMonth), "00:00", MARKET_TIME_ZONE),
          lt: zonedInputToUtc(monthStart(qYear, qMonth + 1), "00:00", MARKET_TIME_ZONE),
        },
      },
      select: { dateTime: true, impact: true },
    }),
  ]);

  const eventsByDate: Record<string, { impact: string }[]> = {};
  for (const ev of monthEvents) {
    const key = tradingDayKey(ev.dateTime);
    (eventsByDate[key] ??= []).push({ impact: ev.impact });
  }

  return (
    <Page width="wide" className="space-y-8">
      <PageHeader title="Takvim" sub="Saatler ET" />
      {/* investing.com Economic Calendar */}
      <div>
        <h2 className="text-sm font-semibold mb-3 uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>
          Ekonomik Takvim
        </h2>
        <InvestingCalendarWidget />
      </div>

      {/* Aylık Quarter (Q1-Q4) görünümü */}
      <div>
        <MonthlyQuarterGrid year={qYear} month={qMonth} eventsByDate={eventsByDate} />
      </div>

      {/* Manuel olay listesi */}
      <div>
        <h2 className="text-sm font-semibold mb-3 uppercase tracking-wide" style={{ color: "var(--color-text-muted)" }}>
          Haberlerin
        </h2>
        <CalendarClient events={events} isAdmin={dbUser?.role === "ADMIN"} />
      </div>
    </Page>
  );
}

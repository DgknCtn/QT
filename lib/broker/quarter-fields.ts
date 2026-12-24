import type { QuarterCycle, Session } from "@prisma/client";
import { resolveQuarter } from "@/lib/market-clock/quarters";

const QUARTERS = ["Q1", "Q2", "Q3", "Q4"] as const satisfies readonly QuarterCycle[];
const SESSION_BY_NAME: Record<string, Session> = {
  London: "LONDON",
  "NY AM": "NY_AM",
  "NY PM": "NY_PM",
  Asia: "ASIA",
};

/** Where a position's opening falls in the QT grid, always in ET. */
export function quarterFields(entryTime: Date): {
  session: Session | null;
  quarter90: QuarterCycle;
  quarterMicro: QuarterCycle;
} {
  const q = resolveQuarter(entryTime);
  return {
    session: SESSION_BY_NAME[q.session.name] ?? null,
    quarter90: QUARTERS[q.activeQIndex],
    quarterMicro: QUARTERS[q.microIndex],
  };
}

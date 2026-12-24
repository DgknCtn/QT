import { addDaysToColumn, dayColumnKey, tradingDateColumn, weekStartColumn } from "@/lib/time/format";
import { MARKET_TIME_ZONE, startOfZonedDay } from "@/lib/time/trading-day";

export const PERIODS = [
  { value: "all", label: "Tümü" },
  { value: "week", label: "Bu Hafta" },
  { value: "month", label: "Bu Ay" },
  { value: "30d", label: "Son 30 Gün" },
  { value: "90d", label: "Son 90 Gün" },
] as const;

export type Period = (typeof PERIODS)[number]["value"];

export function parsePeriod(value: string | undefined): Period {
  return PERIODS.find((p) => p.value === value)?.value ?? "all";
}

/** First ET day of the period, as a calendar day column value. */
export function periodStart(period: Period): Date | null {
  const today = tradingDateColumn(new Date());
  if (period === "week") return weekStartColumn(today);
  if (period === "month") return addDaysToColumn(today, 1 - today.getUTCDate());
  if (period === "30d") return addDaysToColumn(today, -30);
  if (period === "90d") return addDaysToColumn(today, -90);
  return null;
}

/** The same start as a moment, for positions. */
export function periodStartInstant(period: Period): Date | null {
  const day = periodStart(period);
  return day && startOfZonedDay(dayColumnKey(day), MARKET_TIME_ZONE);
}

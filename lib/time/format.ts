import { TZDate } from "@date-fns/tz";
import { format, type FormatOptions } from "date-fns";
import { tr } from "date-fns/locale/tr";
import { MARKET_TIME_ZONE, dayKeyInZone, tradingDayKey } from "./trading-day";

/**
 * Showing and reading dates without the server's or browser's own time zone.
 *
 * Two kinds of value look alike as a `Date` and must not be mixed up:
 *
 *   instant       a moment (`entryTime`, `dateTime`). Show it in a named zone.
 *   calendar day  an `@db.Date` column (`Trade.date`, `DailyPrep.date`,
 *                 `WeeklyReview.weekStart`) or `MarketDay.date`. It arrives as
 *                 UTC midnight, so converting it to ET would move it a day back.
 */

/** An instant as wall time in `zone`, with Turkish day and month names. */
export function formatInZone(d: Date | string, zone: string, pattern: string, options?: FormatOptions): string {
  return format(new TZDate(new Date(d).getTime(), zone), pattern, { locale: tr, ...options });
}

/** An instant in market time (ET). Add the "ET" label wherever it shows a clock time. */
export function formatEt(d: Date | string, pattern: string, options?: FormatOptions): string {
  return formatInZone(d, MARKET_TIME_ZONE, pattern, options);
}

/** A calendar day column. Also accepts a plain `"2026-08-20"` key. */
export function formatDay(d: Date | string, pattern: string, options?: FormatOptions): string {
  return formatInZone(d, "UTC", pattern, options);
}

/** `"2026-08-20"` for a calendar day column. */
export function dayColumnKey(d: Date | string): string {
  return new Date(d).toISOString().slice(0, 10);
}

/** The ET day of an instant, as the value a calendar day column stores. */
export function tradingDateColumn(d: Date): Date {
  return new Date(`${tradingDayKey(d)}T00:00:00.000Z`);
}

/** Monday of the week a calendar day column falls in, as a column value. */
export function weekStartColumn(day: Date): Date {
  return addDaysToColumn(day, -((day.getUTCDay() + 6) % 7));
}

export function addDaysToColumn(day: Date, days: number): Date {
  return new Date(day.getTime() + days * 86_400_000);
}

/** Values for `<input type="date">` and `<input type="time">`. */
export function toZonedInput(d: Date | string, zone: string): { date: string; time: string } {
  return { date: dayKeyInZone(new Date(d), zone), time: formatInZone(d, zone, "HH:mm") };
}

/** The instant those two inputs name in `zone`; an invalid `Date` if malformed. */
export function zonedInputToUtc(date: string, time: string, zone: string): Date {
  const d = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const t = /^(\d{1,2}):(\d{2})$/.exec(time);
  if (!d || !t || Number(t[1]) > 23 || Number(t[2]) > 59) return new Date(NaN);
  return new Date(new TZDate(+d[1], +d[2] - 1, +d[3], +t[1], +t[2], zone).getTime());
}

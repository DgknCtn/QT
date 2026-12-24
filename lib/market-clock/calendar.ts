import { zonedInputToUtc } from "@/lib/time/format";
import { MARKET_TIME_ZONE } from "@/lib/time/trading-day";
import { getEtParts } from "./quarters";

/**
 * When CME equity index futures (NQ, ES, YM, RTY) trade on Globex, in ET.
 *
 * Sessions belong to a trade date: they open at 18:00 the evening before and
 * close at 17:00, or earlier on the days below. Crypto never closes.
 *
 * Source: CME Group publishes the hours at
 * https://www.cmegroup.com/trading-hours.html (Chicago time, ET is an hour
 * later) and may change them until about two weeks before a holiday. That site
 * refuses automated reads, so these were copied on 2026-12-25 from two
 * schedules that cite it and agree with each other:
 *   https://www.financecalendar.com/futures-market-holidays/
 *   https://crosstrade.io/blog/cme-trading-hours-2027
 * Add each new year here and extend KNOWN_UNTIL.
 */

export type ClockMarket = "futures" | "crypto";

const KNOWN_FROM = "2026-12-24";
const KNOWN_UNTIL = "2027-12-31";

/** `close` is the early close in ET; null means the trade date has no session. */
const SPECIAL_DAYS: Record<string, { name: string; close: string | null }> = {
  "2026-12-24": { name: "Noel arifesi", close: "13:15" },
  "2026-12-25": { name: "Noel", close: null },
  "2027-01-01": { name: "Yılbaşı", close: null },
  "2027-01-18": { name: "Martin Luther King Günü", close: "13:00" },
  "2027-02-15": { name: "Başkanlar Günü", close: "13:00" },
  "2027-03-26": { name: "Kutsal Cuma", close: null },
  "2027-05-31": { name: "Anma Günü", close: "13:00" },
  "2027-06-18": { name: "Juneteenth", close: "13:00" },
  "2027-07-05": { name: "Bağımsızlık Günü", close: "13:00" },
  "2027-09-06": { name: "İşçi Bayramı", close: "13:00" },
  "2027-11-25": { name: "Şükran Günü", close: "13:00" },
  "2027-11-26": { name: "Şükran Günü ertesi", close: "13:15" },
  "2027-12-24": { name: "Noel", close: null },
};

const OPEN_HOUR = 18;
const REGULAR_CLOSE = "17:00";
const DAILY_BREAK = "günlük ara";

const addDays = (day: string, n: number) =>
  new Date(Date.parse(day) + n * 86_400_000).toISOString().slice(0, 10);
const weekday = (day: string) => new Date(day).getUTCDay();
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const isWeekend = (day: string) => weekday(day) === 0 || weekday(day) === 6;
const hasSession = (day: string) => !isWeekend(day) && SPECIAL_DAYS[day]?.close !== null;

export type FuturesStatus = {
  open: boolean;
  /** Why it is closed; null while open. */
  reason: string | null;
  /** Closed only for the hour between two sessions. */
  dailyBreak: boolean;
  /** The next open; null while open. */
  reopensAt: Date | null;
  /** False outside the years listed here: then only normal hours are applied. */
  holidaysKnown: boolean;
};

export function futuresStatus(now: Date): FuturesStatus {
  const et = getEtParts(now);
  const pad = (n: number) => String(n).padStart(2, "0");
  const today = `${et.y}-${pad(et.mo)}-${pad(et.d)}`;
  const holidaysKnown = today >= KNOWN_FROM && today <= KNOWN_UNTIL;

  const evening = et.h >= OPEN_HOUR;
  const tradeDate = evening ? addDays(today, 1) : today;
  const close = SPECIAL_DAYS[tradeDate]?.close ?? REGULAR_CLOSE;
  if (hasSession(tradeDate) && (evening || et.h * 60 + et.min < minutes(close)))
    return { open: true, reason: null, dailyBreak: false, reopensAt: null, holidaysKnown };

  // This trade date is over or never opens; the next one with a session is next.
  let next = addDays(tradeDate, 1);
  while (!hasSession(next)) next = addDays(next, 1);
  const reopensAt = zonedInputToUtc(addDays(next, -1), `${OPEN_HOUR}:00`, MARKET_TIME_ZONE);

  const holiday = SPECIAL_DAYS[tradeDate];
  const reason =
    holiday && !(holiday.close && et.h * 60 + et.min >= minutes(REGULAR_CLOSE))
      ? holiday.name
      : isWeekend(addDays(next, -1)) || isWeekend(tradeDate)
        ? "hafta sonu"
        : DAILY_BREAK;
  return { open: false, reason, dailyBreak: reason === DAILY_BREAK, reopensAt, holidaysKnown };
}

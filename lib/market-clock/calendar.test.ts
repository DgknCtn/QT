import { describe, expect, it } from "vitest";
import { computeState } from "@/components/market-clock/use-market-clock";
import { computePrepAutoFill } from "@/lib/prep/clock-autofill";
import { zonedInputToUtc } from "@/lib/time/format";
import { futuresStatus } from "./calendar";

const et = (date: string, time: string) => zonedInputToUtc(date, time, "America/New_York");
const open = (date: string, time: string) => futuresStatus(et(date, time)).open;

it("24 Dec 2026 15:00 ET: futures closed, crypto in Q3", () => {
  const now = et("2026-12-24", "15:00");
  const futures = computeState(now, "ET");
  expect(futures.marketClosed).toBe(true);
  expect(futures.marketStatusLabel).toBe("Futures kapalı: Noel arifesi · Açılışa 3g 3sa (Paz 18:00 ET)");
  const crypto = computeState(now, "ET", "crypto");
  expect(crypto.marketClosed).toBe(false);
  expect([crypto.session.name, crypto.activeQIndex]).toEqual(["NY PM", 2]);
});

describe("futuresStatus", () => {
  it.each([
    // [what, date, last open minute, first closed minute]
    ["daily break", "2026-08-12", "16:59", "17:00"],
    ["weekly close", "2026-08-14", "16:59", "17:00"],
    ["Christmas Eve", "2026-12-24", "13:14", "13:15"],
    ["New Year's Eve", "2026-12-31", "16:59", "17:00"],
    ["Martin Luther King Day", "2027-01-18", "12:59", "13:00"],
    ["day after Thanksgiving", "2027-11-26", "13:14", "13:15"],
  ])("%s", (_what, date, lastOpen, closed) => {
    expect(open(date, lastOpen)).toBe(true);
    expect(open(date, closed)).toBe(false);
  });

  it.each([
    ["daily break", "2026-08-12", "17:30", "2026-08-12"],
    ["weekend", "2026-08-15", "12:00", "2026-08-16"],
    ["holiday Monday", "2027-01-18", "14:00", "2027-01-18"],
    ["Christmas Day", "2026-12-25", "10:00", "2026-12-27"],
    ["New Year's Day", "2027-01-01", "10:00", "2027-01-03"],
    // The clocks go forward this Sunday, so the wait is an hour shorter.
    ["weekend of a clock change", "2027-03-13", "12:00", "2027-03-14"],
  ])("reopens at 18:00 ET after: %s", (_what, date, time, reopenDay) => {
    expect(futuresStatus(et(date, time)).reopensAt).toEqual(et(reopenDay, "18:00"));
  });

  it("says when a year's holidays are not known", () => {
    expect(futuresStatus(et("2027-06-01", "12:00")).holidaysKnown).toBe(true);
    expect(futuresStatus(et("2028-06-01", "12:00")).holidaysKnown).toBe(false);
  });
});

describe("prep autofill", () => {
  it("fills through the daily break and for crypto, not on a futures holiday", () => {
    expect(computePrepAutoFill(et("2026-08-12", "17:30")).session).toBe("NY_PM");
    expect(computePrepAutoFill(et("2026-12-24", "15:00")).session).toBeNull();
    expect(computePrepAutoFill(et("2026-12-24", "15:00"), "crypto").session).toBe("NY_PM");
  });
});

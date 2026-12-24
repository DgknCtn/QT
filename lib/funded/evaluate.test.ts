import { describe, expect, it } from "vitest";
import { evaluateFundedAccount, type EquityPoint, type FundedRules } from "./evaluate";

const rules: FundedRules = {
  profitTarget: 900, maxDailyLoss: 0, maxTotalLoss: 1000,
  drawdownMode: "STATIC", drawdownLocksAtStart: false, dailyLossBase: "DAY_START",
  minTradingDays: null, consistencyPct: null,
};
const at = (day: number, hour = 14) => new Date(Date.UTC(2026, 7, day, hour));
const now = at(12, 20);
const run = (points: [number, number, number?][], o: Partial<FundedRules> = {}, todayPnl?: number) =>
  evaluateFundedAccount({
    rules: { ...rules, ...o }, base: 10_000, now, todayPnl,
    points: points.map(([day, equity, hour]): EquityPoint => ({ at: at(day, hour), equity })),
  });

describe("total drawdown", () => {
  it("static: the floor never moves", () => {
    expect(run([[10, 11_500], [11, 10_200]])).toMatchObject({ floor: 9_000, drawdownLeft: 1_200, breach: null });
    expect(run([[10, 9_000]]).breach).toBe("TOTAL");
  });

  it("trailing: the floor follows the highest equity, also within the day", () => {
    const s = run([[12, 11_500, 14], [12, 10_600, 15]], { drawdownMode: "TRAILING" });
    expect(s).toMatchObject({ floor: 10_500, drawdownLeft: 100, breach: null });
    expect(run([[12, 11_500, 14], [12, 10_500, 15]], { drawdownMode: "TRAILING" }).breach).toBe("TOTAL");
  });

  it("trailing: a breach stays a breach after a recovery", () => {
    expect(run([[10, 11_500], [11, 10_400], [12, 13_000]], { drawdownMode: "TRAILING" }).breach).toBe("TOTAL");
  });

  it("trailing with a lock: the floor stops at the starting balance", () => {
    expect(run([[10, 13_000], [11, 10_500]], { drawdownMode: "TRAILING", drawdownLocksAtStart: true })).toMatchObject({ floor: 10_000, breach: null });
  });

  it("end of day: only the day's close raises the floor", () => {
    const eod = { drawdownMode: "EOD" as const };
    expect(run([[12, 12_000, 14], [12, 10_100, 15]], eod)).toMatchObject({ floor: 9_000, breach: null });
    expect(run([[11, 12_000], [12, 11_100]], eod)).toMatchObject({ floor: 11_000, breach: null });
    expect(run([[11, 12_000], [12, 11_000]], eod).breach).toBe("TOTAL");
  });
});

describe("daily loss", () => {
  it("is measured from the day's start or from its highest point", () => {
    const day: [number, number, number?][] = [[11, 10_400], [12, 10_700, 14], [12, 10_300, 15]];
    expect(run(day, { maxDailyLoss: 300 })).toMatchObject({ dayLoss: 100, dayLeft: 200, breach: null });
    expect(run(day, { maxDailyLoss: 300, dailyLossBase: "DAY_HIGH" })).toMatchObject({ dayLoss: 400, dayLeft: 0, breach: "DAILY" });
  });

  it("starts afresh on a new day, and takes a typed figure for today", () => {
    expect(run([[11, 9_800]], { maxDailyLoss: 300 }).dayLoss).toBe(0);
    expect(run([[12, 9_900]], { maxDailyLoss: 300 }, -250).dayLoss).toBe(250);
  });
});

describe("passing the phase", () => {
  it("needs the target, the days and the consistency rule together", () => {
    const steady: [number, number][] = [[10, 10_300], [11, 10_600], [12, 10_900]];
    expect(run(steady, { minTradingDays: 3, consistencyPct: 40 })).toMatchObject({ profit: 900, tradingDays: 3, passed: true });
    expect(run(steady, { minTradingDays: 4 }).passed).toBe(false);
    expect(run([[10, 10_800], [11, 10_900]], { consistencyPct: 50 })).toMatchObject({ consistent: false, passed: false });
    expect(run([[10, 10_800]]).passed).toBe(false);
  });

  it("is not passed after a breach", () => {
    expect(run([[10, 8_900], [11, 11_000]]).passed).toBe(false);
  });
});

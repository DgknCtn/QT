import { describe, expect, it } from "vitest";
import { breakdown, describePnl, measureExperiment, SMALL_SAMPLE, type ExperimentTrade } from "./edge";

describe("describePnl", () => {
  it("shows what one bad trade hides", () => {
    expect(describePnl([{ netPnl: 10 }, { netPnl: 20 }, { netPnl: -100 }, { netPnl: 30 }])).toMatchObject({
      count: 4, net: -40, median: 15, worst: -100, netWithoutWorst: 60, wins: 3, small: true,
    });
  });

  it("leaves unknown results out instead of counting them as zero", () => {
    expect(describePnl([{ netPnl: null }, { netPnl: 5 }])).toMatchObject({ count: 1, median: 5 });
    expect(describePnl([{ netPnl: null }])).toMatchObject({ count: 0, median: null, worst: null, netWithoutWorst: null });
  });

  it("has no result without the worst trade when there is only one", () => {
    expect(describePnl([{ netPnl: 5 }]).netWithoutWorst).toBeNull();
  });

  it("stops calling a sample small at the threshold", () => {
    const many = Array.from({ length: SMALL_SAMPLE }, () => ({ netPnl: 1 }));
    expect(describePnl(many).small).toBe(false);
    expect(describePnl(many.slice(1)).small).toBe(true);
  });

  it("averages R only over trades with a risk", () => {
    expect(describePnl([{ netPnl: 50, riskUsd: 25 }, { netPnl: -10, riskUsd: 10 }, { netPnl: 99, riskUsd: null }]).r).toEqual({ count: 2, average: 0.5 });
    expect(describePnl([{ netPnl: 50, riskUsd: 0 }]).r).toBeNull();
  });
});

it("breaks down by label, largest group first, without empty groups", () => {
  const rows = breakdown([{ netPnl: 1, k: "a" }, { netPnl: 2, k: "b" }, { netPnl: 3, k: "b" }, { netPnl: null, k: "c" }], (t) => t.k);
  expect(rows.map((r) => [r.label, r.stat.net])).toEqual([["b", 5], ["a", 1]]);
});

describe("measureExperiment", () => {
  const start = new Date("2026-08-10T00:00:00Z");
  const trade = (hour: number, netPnl: number, quarter90: "Q1" | "Q2" = "Q1"): ExperimentTrade => {
    const entryTime = new Date(start.getTime() + hour * 3_600_000);
    return { entryTime, exitTime: entryTime, netPnl, riskUsd: null, session: "NY_AM", quarter90, instrument: "NQ" };
  };
  const rule = { session: null, quarter90: "Q2" as const, startedAt: start, targetCount: 2 };

  it("compares the trades after the start with as many before it", () => {
    const m = measureExperiment([trade(-3, -9), trade(-2, 4), trade(-1, -6, "Q2"), trade(1, 5), trade(2, -7, "Q2"), trade(3, 100)], rule);
    expect(m).toMatchObject({ done: 2, finished: true });
    expect(m.after.net).toBe(-2);
    expect(m.before.net).toBe(-2);
    expect(m.broken).toMatchObject({ count: 1, net: -7 });
  });

  it("is unfinished until enough trades are in", () => {
    expect(measureExperiment([trade(1, 5)], rule)).toMatchObject({ done: 1, finished: false });
  });

  it("needs both the session and the quarter to match when both are set", () => {
    const both = { ...rule, session: "LONDON" as const };
    expect(measureExperiment([trade(1, 5, "Q2")], both).broken.count).toBe(0);
  });
});
